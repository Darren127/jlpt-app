import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { n5Done, stamped, stationOf, walked, type Station } from '../../core/trip'
import { outfit, SAY } from '../../core/voice'
import { lightAt } from '../art/light'
import { PICS } from '../art/pics'
import { landscape } from '../art/scenes'
import { seal } from '../art/seal'
import { CLIMB, stairs, step } from '../art/stairs'
import { confetti, fireworks } from '../fx/fireworks'
import { playOnce } from '../audio'
import { usePassed } from '../plan'
import { sfx, soundOn } from '../sfx'
import { Daruma } from './Daruma'
import { Stamp } from './Hana'
import { Lamp, LampInk } from './Lamp'
import { Land, LightAt, Sky, useLight } from './Scenery'

export const WordPic = ({ id, size = 92 }: { id: string; size?: number }) => PICS[id]
  ? <svg className="pic" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: PICS[id] }} /> : null

/** 一站的朱印。got：已经盖上 */
export const Seal = ({ s, got }: { s: Station; got: boolean }) =>
  <svg className={got ? 'seal got' : 'seal'} viewBox="0 0 120 120" aria-hidden="true" dangerouslySetInnerHTML={{ __html: seal(s.id, s.ja, got ? 'var(--stamp)' : 'currentColor') }} />

/** 泡在木桶里的达摩：今天的事都做完了 */
export const Tub = ({ done }: { done?: boolean }) => <span className="tub">
  <svg className="steam" viewBox="0 0 120 60" aria-hidden="true"><path d="M34 56q-8-10 0-20t0-22" /><path d="M60 52q-8-10 0-20t0-24" /><path d="M86 56q-8-10 0-20t0-22" /></svg>
  <Daruma mood="smile" wear="towel" done={done} />
  <svg className="wood" viewBox="0 0 150 72" aria-hidden="true">
    <defs><linearGradient id="tub-w" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#8A5429" /><stop offset=".28" stopColor="#D49A5C" /><stop offset=".62" stopColor="#BD7F43" /><stop offset="1" stopColor="#74431F" /></linearGradient></defs>
    <path d="M3 10Q75 26 147 10L139 62Q75 78 11 62Z" fill="url(#tub-w)" />
    <path d="M22 14L27 66M41 17L45 69M60 18.500L62 71M90 18.500L88 71M109 17L105 69M128 14L123 66" stroke="#6B3D1B" strokeWidth="1.300" opacity=".55" fill="none" />
    <path d="M5 24Q75 40 145 24L144 31Q75 47 6 31ZM10 50Q75 66 140 50L139 56Q75 72 11 56Z" fill="#E9B64C" /><path d="M5 24Q75 40 145 24M10 50Q75 66 140 50" stroke="#FFE4A0" strokeWidth="1" fill="none" />
    <path d="M3 10Q75 26 147 10Q146 6 143 5Q75 20 7 5Q4 6 3 10Z" fill="#EEC189" />
  </svg>
</span>

/** 闯关：答对一题，达摩跳上一级，点亮一盏灯；答错就倒下，再站起来。爬着爬着天就黑了。 */
export function Climb({ solved, total, down, done }: { solved: number; total: number; down: boolean; done: boolean }) {
  const { L: { season }, now } = useLight()
  const art = useMemo(() => stairs(lightAt(17.5 + (2.7 * solved) / total, season), solved, total), [solved, total, season])
  const { x, y } = step(solved, total), size = 60
  return <div className="climb" aria-hidden="true"><div className="hill">
    <svg viewBox={`0 ${-CLIMB.up} ${CLIMB.w} ${CLIMB.h + CLIMB.up}`} dangerouslySetInnerHTML={{ __html: art }} />
    <div className="climber" style={{ left: `${((x - size / 2 + 5) / CLIMB.w) * 100}%`, top: `${((y + CLIMB.up - size * .955) / (CLIMB.h + CLIMB.up)) * 100}%`, width: `${(size / CLIMB.w) * 100}%` }}>
      <div className={down ? 'down' : undefined}><div className={solved ? 'jump' : undefined} key={solved}><Daruma mood={down ? 'wow' : solved ? 'smile' : 'happy'} wear={outfit(now)} done={done} /></div></div>
    </div>
  </div></div>
}

/** 从卡片后面探出头来的达摩，陪着一起学 */
export function Peek({ n }: { n: number }) {
  const { now } = useLight(), done = n5Done(usePassed())
  return <i className="peek" aria-hidden="true"><Daruma size={64} mood={(['happy', 'smile', 'happy', 'wow'] as const)[n % 4]} wear={outfit(now)} done={done} /></i>
}

/** 过关。通过一课时，会先点亮那盏灯，再盖红花。 */
export function Victory({ station, lamp, stamp, done }: { station: string; lamp?: number; stamp?: string; done?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const t = lamp ? [setTimeout(() => sfx('lamp'), 600), setTimeout(() => sfx('win'), 1300), setTimeout(() => sfx('stamp'), 2050)] : [setTimeout(() => sfx('win'), 150)]
    t.push(setTimeout(() => { if (soundOn()) void playOnce(SAY.win.audio) }, lamp ? 3100 : 2000))
    const end = cv.current ? confetti(cv.current, lamp ? 1.4 : .3) : undefined
    return () => { t.forEach(clearTimeout); end?.() }
  }, [lamp])
  return <LightAt h={20.2}><VictoryView station={station} lamp={lamp} done={done} />
    <canvas ref={cv} className="confetti" aria-hidden="true" />{stamp && <div className="slam"><Stamp>{stamp}</Stamp></div>}</LightAt>
}
function VictoryView({ station, lamp, done }: { station: string; lamp?: number; done?: boolean }) {
  const { L, now } = useLight()
  const s = useMemo(() => landscape(station, L, 'win'), [station, L])
  return <div className={lamp ? 'victory lighting' : 'victory'} aria-hidden="true">
    <LampInk />
    <div className="view"><Sky /></div>
    <svg className="back" viewBox="96 84 300 308" dangerouslySetInnerHTML={{ __html: s.far + s.mid + s.near }} />
    {lamp && <><i className="dark" /><div className="big-lamp"><i className="glow" /><Lamp n={lamp} state="dim" L={L} /><Lamp n={lamp} state="lit" L={L} /></div></>}
    <div className="hero"><Daruma mood="party" wear={outfit(now)} done={done} /></div>
  </div>
}

/** 连对五题：在这一站的夜空放烟花 */
export function Fireworks({ station, done, children }: { station: string; done: boolean; children: ReactNode }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => (cv.current ? fireworks(cv.current) : undefined), [])
  return <main className="fireworks">
    <LightAt h={21.5}><div className="map"><Sky /><div className="stop"><Land id={station} /></div></div></LightAt>
    <canvas ref={cv} aria-hidden="true" />
    <div className="hero"><Daruma mood="party" done={done} /></div>
    {children}
  </main>
}

/** 离下一枚印章还有几课 */
export function StampProgress({ lessonId, passed }: { lessonId: string; passed: Set<string> }) {
  const s = stationOf(lessonId)
  if (!s) return null
  const n = walked(s, passed), got = stamped(s, passed)
  return <div className="stamp-progress">
    <Seal s={s} got={got} />
    <div className="grow stack"><strong>{got ? `得到${s.zh}印章！` : `再过 ${s.ids.length - n} 课，得到${s.zh}印章`}</strong>
      <div className="lights" aria-hidden="true">{s.ids.map((id, i) => <i key={id} className={i < n ? 'on' : undefined} />)}</div>
      {got && <a className="btn" href={`#/letter/${s.id}`}>读达摩的来信</a>}</div>
  </div>
}
