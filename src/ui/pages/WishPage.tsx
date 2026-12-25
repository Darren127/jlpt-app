import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { SAY } from '../../core/voice'
import type { Wish } from '../../data/db'
import { playOnce } from '../audio'
import { Daruma } from '../components/Daruma'
import { Ja } from '../components/Ja'
import { Land, LightAt, Sky, Weather } from '../components/Scenery'
import { sfx } from '../sfx'
import { useStore } from '../store'
import { WISH_LIST, WISH_MARK } from '../wishes'

const EYE = { x: 77.6, y: 56, r: 12.4 } // 达摩的左眼（看的人的右边），在 120×120 里的位置
const DOTS = Array.from({ length: 49 }, (_, i) => [(i % 7) - 3, Math.floor(i / 7) - 3]).filter(([x, y]) => x * x + y * y <= 9.5).map(([x, y]) => [EYE.x + x * 2.9, EYE.y + y * 2.9])
const BRUSH = 4.6

/** 用手指把眼睛涂满 */
function Eye({ onDone }: { onDone: () => void }) {
  const [ink, setInk] = useState<string[]>([])
  const [full, setFull] = useState(false)
  const seen = useRef(new Set<number>()), pen = useRef<number | null>(null)
  function at(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect(), k = 120 / (r.width || 120), x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k
    DOTS.forEach(([a, b], i) => { if (Math.hypot(a - x, b - y) < BRUSH) seen.current.add(i) })
    return `${x.toFixed(1)} ${y.toFixed(1)}`
  }
  const check = (need: number) => { if (!full && seen.current.size >= DOTS.length * need) { setFull(true); pen.current = null; onDone() } }
  const down = (e: PointerEvent<SVGSVGElement>) => { if (pen.current !== null || full) return; pen.current = e.pointerId; e.currentTarget.setPointerCapture?.(e.pointerId); const p = at(e); setInk(s => [...s, `M${p}h.01`]); check(.86) }
  const move = (e: PointerEvent<SVGSVGElement>) => { if (pen.current !== e.pointerId) return; const p = at(e); setInk(s => [...s.slice(0, -1), `${s.at(-1)}L${p}`]); check(.86) }
  const up = (e: PointerEvent<SVGSVGElement>) => { if (pen.current === e.pointerId) { pen.current = null; check(.6) } }
  return <svg className="eye-pad" viewBox="0 0 120 120" role="img" aria-label="用手指把达摩的眼睛涂黑" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <defs><clipPath id="eye-clip"><circle cx={EYE.x} cy={EYE.y} r={EYE.r - 1.200} /></clipPath></defs>
    <circle className="ring" cx={EYE.x} cy={EYE.y} r={EYE.r + 3.4} fill="none" stroke="#F2B84B" strokeWidth="1.300" strokeDasharray="3 2.600" />
    <g clipPath="url(#eye-clip)" fill="none" stroke="#1C1A22" strokeWidth={BRUSH * 2} strokeLinecap="round" strokeLinejoin="round">{ink.map((d, i) => <path key={i} d={d} />)}{full && <circle className="fill" cx={EYE.x} cy={EYE.y} r="5" />}</g>
  </svg>
}

type Step = 'meet' | 'choose' | 'paint' | 'promise'
/** 许愿：说出愿望，给达摩画上第一只眼 */
export function WishPage({ onDone }: { onDone: () => void }) {
  const { snap, latest, save } = useStore()
  const old = snap.settings.wish
  const [step, setStep] = useState<Step>(old ? 'choose' : 'meet')
  const [wish, setWish] = useState<Wish>(old ?? { kind: 'exam', text: WISH_LIST[0].text })
  const [painted, setPainted] = useState(!!old)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus({ preventScroll: true }) }, [step])
  const speak = (src: string) => { if (latest().settings.sound !== false) void playOnce(src) }
  const keep = (w: Wish | null) => save({ settings: { ...latest().settings, wish: w } })

  function promise() {
    const w = { ...wish, text: wish.text.trim() || WISH_LIST[0].text }
    setWish(w)
    if (painted) { keep(w); onDone() } else { setStep('paint'); speak(SAY.paint.audio) }
  }
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  function seen() {
    if (painted) return
    keep(wish); sfx('lamp')
    timers.current.push(setTimeout(() => { setPainted(true); speak(SAY.see.audio) }, 650), setTimeout(() => setStep('promise'), 1500))
  }

  return <main className={`wish-page ${step}`}>
    <LightAt h={18.9}><div className="map" aria-hidden="true"><Sky /><div className="stop"><Land id="hiragana" /></div><Weather /></div></LightAt>
    <div className="wish-daruma"><div className="zoom">
      <Daruma size={240} blind={!painted} mood={step === 'promise' ? 'smile' : step === 'paint' && !painted ? 'calm' : painted ? 'happy' : 'calm'} belly={step === 'paint' || step === 'promise' || old ? WISH_MARK[wish.kind] : undefined} />
      {step === 'paint' && !painted && <Eye onDone={seen} />}
    </div></div>
    <section className="trip-card">
      {step === 'meet' && <>
        <h1 ref={title} tabIndex={-1}>这是达摩</h1>
        <p>它还没有眼睛，看不见夜里的路。</p>
        <p>在日本，人们先对达摩许一个愿，给它画上一只眼。愿望实现的那天，再画另一只。</p>
        <button className="btn main" onClick={() => { setStep('choose'); speak(SAY.wish.audio) }}>许一个愿</button>
        <button className="btn plain small" onClick={() => { keep(null); onDone() }}>以后再说</button></>}
      {step === 'choose' && <>
        <Ja text={SAY.wish.ja} furigana="always" /><h1 ref={title} tabIndex={-1}>你为什么想学日语？</h1>
        <div className="wishes" role="radiogroup" aria-label="选一个愿望">
          {WISH_LIST.map(w => <label key={w.kind}><input type="radio" name="wish" checked={wish.kind === w.kind} onChange={() => setWish({ kind: w.kind, text: w.text })} /><i className="mark" lang="ja" aria-hidden="true" style={{ '--n': WISH_MARK[w.kind].length } as CSSProperties}>{WISH_MARK[w.kind]}</i><span><strong>{w.label}</strong><span className="small muted">{w.text}</span></span></label>)}
          <label><input type="radio" name="wish" checked={wish.kind === 'other'} onChange={() => setWish({ kind: 'other', text: old?.kind === 'other' ? old.text : '' })} /><i className="mark" lang="ja" aria-hidden="true">夢</i><span><strong>自己写</strong></span></label>
        </div>
        {wish.kind === 'other' && <input className="field any" autoFocus maxLength={40} placeholder="写下你的愿望" aria-label="写下你的愿望" value={wish.text} onChange={e => setWish({ kind: 'other', text: e.target.value })} />}
        <button className="btn main" disabled={!wish.text.trim()} onClick={promise}>{painted ? '就是这个愿望' : '把愿望交给达摩'}</button></>}
      {step === 'paint' && <>
        <Ja text={painted ? SAY.see.ja : SAY.paint.ja} furigana="always" /><h1 ref={title} tabIndex={-1}>{painted ? '它看见你了！' : '用手指，把它的眼睛涂黑'}</h1>
        {!painted && <button className="btn plain small" onClick={seen}>帮我画好</button>}</>}
      {step === 'promise' && <>
        <Ja text={SAY.promise.ja} furigana="always" /><h1 ref={title} tabIndex={-1}>约好了</h1>
        <p className="wish-text any">{wish.text}</p>
        <p>你每通过一课，就为达摩点亮路边的一盏灯。走完 N5，它会得到另一只眼睛。</p>
        <button className="btn main" onClick={onDone}>一起出发</button></>}
    </section>
  </main>
}
