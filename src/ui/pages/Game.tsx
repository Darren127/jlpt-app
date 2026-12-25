import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { plain } from '../../core/furigana'
import { answerGame, CHEER, kanaRound, startGame, wordRound, type GameItem } from '../../core/game'
import { shuffle } from '../../core/quiz'
import { streak } from '../../core/streak'
import type { Snapshot } from '../../data/db'
import { keepOffline, playOnce, stop } from '../audio'
import { AudioButton } from '../components/AudioButton'
import { Notice, Shout, Study } from '../components/Bits'
import { Icon } from '../components/Icon'
import { FuriganaContext, furiganaFor, Gloss, Ja } from '../components/Ja'
import { addToday, go, type Content } from '../hooks'
import { useStore } from '../store'
import { PIC_GROUPS } from '../art/pics'
import { Climb, Fireworks, Victory, WordPic } from '../components/Scenes'
import { n5Done, stationOf } from '../../core/trip'
import { SAY } from '../../core/voice'
import { sfx, soundOn } from '../sfx'
import { currentPlan, usePassed } from '../plan'

/** 学过的词，按课程顺序；课上到一半时只算学完的小段 */
const learnedWords = (c: Content, s: Snapshot) => c.pack.lessons.flatMap(l => l.wordIds.slice(0, (s.lessons.find(x => x.lessonId === l.id)?.blocksDone ?? 0) * 4))
const learnedKana = (c: Content, s: Snapshot) => c.kana.filter(k => s.settings.kanaPassed || s.lessons.some(x => x.lessonId === `kana-${k.lesson}` && x.blocksDone === 4))

export const canPlay = (c: Content, s: Snapshot) => learnedWords(c, s).length > 0 || learnedKana(c, s).length > 0
function newRound(c: Content, s: Snapshot, lessonId?: string): GameItem[] {
  const ids = learnedWords(c, s)
  if (!ids.length) return kanaRound(learnedKana(c, s))
  const cards = new Set(s.cards.map(x => x.id))
  return wordRound(ids.map(c.word), c.pack.grammar.filter(g => cards.has(g.id)), c.pack.words, lessonId ? ids.slice(-4) : [], Math.random, PIC_GROUPS)
}

/** lessonId：学完一小段后来玩，玩完回到那一课 */
export function Game({ c, lessonId }: { c: Content; lessonId?: string }) {
  const [round, setRound] = useState(0)
  return <Round key={round} c={c} lessonId={lessonId} again={() => setRound(round + 1)} />
}

function Round({ c, lessonId, again }: { c: Content; lessonId?: string; again: () => void }) {
  const { snap, latest, save } = useStore()
  const [g, setG] = useState(() => startGame(newRound(c, latest(), lessonId)))
  const [result, setResult] = useState<boolean | null>(null)
  const [noAudio, setNoAudio] = useState(false)
  const [party, setParty] = useState(0)
  const wish = n5Done(usePassed())
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (result !== null) next.current?.focus() }, [result])
  const [srcs] = useState(() => g.queue.flatMap(q => (q.kind === 'match' ? q.pairs.map(p => p.audio) : [q.audio])))
  useEffect(() => { void keepOffline(srcs) }, [srcs])
  useEffect(() => stop, [])
  // 放烟花时达摩说一声。先点了「继续爬」就不说，免得盖住下一题的录音
  useEffect(() => {
    if (!party) return
    const t = setTimeout(() => { if (soundOn()) void playOnce(SAY.combo.audio) }, 750)
    return () => clearTimeout(t)
  }, [party])

  const plan = currentPlan(c, snap)
  const station = (stationOf(lessonId ?? plan.lessonId ?? '') ?? stationOf(c.pack.lessons.at(-1)!.id)!).id
  const lesson = c.pack.lessons.find(l => l.id === lessonId)
  const more = !!lesson && plan.lessonId === lesson.id && (plan.blocks > 0 || plan.testPending)
  const leave = !more ? 'today' : plan.testPending ? `test/${lessonId}` : `learn/${lessonId}`

  function advance(r: boolean | 'skip') {
    const to = answerGame(g, r)
    setG(to); setResult(null); setNoAudio(false)
    if (r === true && to.combo % CHEER === 0 && to.queue.length) { setParty(to.combo); sfx('combo') }
    if (r === false) sfx('up')
    if (!to.queue.length) save({ log: [addToday(latest().log, { games: 1 })] })
  }

  if (!g.total) return <Study title="闯关" foot={<button className="btn main" onClick={() => go('today')}>回到地图</button>}><Notice><p>先学一点新内容，再来闯关。</p></Notice></Study>

  const item = g.queue[0]
  if (!item) {
    const clean = g.total - g.missed.length
    return (
      <Study title="闯关" exit="退出" scene={<Victory station={station} done={wish} />} foot={more
        ? <><button className="btn even" onClick={again}>再来一局</button><button className="btn main" onClick={() => go(leave)}>{plan.testPending ? '去做测验' : '继续学'}</button></>
        : <><button className="btn even" onClick={() => go(leave)}>回到地图</button><button className="btn main" onClick={again}>再来一局</button></>}>
        <div className="passed" role="status">
          <p lang="ja" className="praise">よくできました</p>
          <h2>过关了。</h2>
        </div>
        <ul className="tiles">
          <li><b className="num">{clean} / {g.total} 题</b><span className="small muted">一次就答对</span></li>
          <li><b className="num">{g.best} 题</b><span className="small muted">最多连对</span></li>
          <li><b className="num">{streak(snap.log, new Date())} 天</b><span className="small muted">连续学习</span></li>
        </ul>
      </Study>
    )
  }

  if (party) return <Fireworks station={station} done={wish}><div className="cheer-up" role="status"><p lang="ja" className="praise">すごい！</p><h1>连对 {party} 题</h1><p>再亮 {g.queue.length} 盏灯就到山顶了</p>
    <button autoFocus className="btn main wide" onClick={() => setParty(0)}>继续爬</button></div></Fireworks>

  const body = { item, done: result !== null, onDone: (ok: boolean) => { setResult(ok); sfx(ok ? 'right' : 'wrong', g.combo) }, onNoAudio: () => setNoAudio(true) }
  const combo = result ? g.combo + 1 : 0
  return (
    <FuriganaContext value={furiganaFor(snap.settings.furigana)}>
      <Study title="闯关" at={g.solved + +!!result} of={g.total} exit="退出，这一局不保存" scene={<Climb solved={g.solved + +!!result} total={g.total} down={result === false} done={wish} />}
        foot={result !== null && <div className={`verdict ${result ? 'good' : 'bad'}`}>
          <div role="status" className="coach">
            <div className="row"><p className="grow"><strong>{result ? (combo > 1 ? `答对了，连对 ${combo} 题` : '答对了') : '没关系，再站起来'}</strong></p><Shout ok={result} seed={g.turn} /></div>
            {result && g.missed.includes(item.id) && <p className="small">刚才错过，这次记住了。</p>}
            {item.kind !== 'match' && <div className="answer"><Ja text={item.ja} furigana="always" /><p>{item.zh}</p></div>}
            {item.kind === 'order' && <Gloss items={item.gloss} />}
          </div>
          <button ref={next} className="btn main wide" onClick={() => advance(result)}>{g.queue.length === 1 && result ? '看结果' : result ? '下一题' : '站起来'}</button>
        </div>}>
        <div className="stack game" key={g.turn}>
          {g.missed.includes(item.id) && <p className="small muted">答错过的题，再来一次</p>}
          {item.kind === 'match' ? <Match {...body} item={item} /> : item.kind === 'listen' ? <Listen {...body} item={item} /> : <Tiles {...body} item={item} />}
          {noAudio && result === null && <button className="btn" onClick={() => advance('skip')}>跳过这题，不计分</button>}
        </div>
      </Study>
    </FuriganaContext>
  )
}

interface Body<K extends GameItem['kind']> { item: Extract<GameItem, { kind: K }>; done: boolean; onDone: (ok: boolean) => void; onNoAudio: () => void }
const Mark = ({ ok }: { ok: boolean }) => <Icon name={ok ? 'check' : 'cross'} />

function Match({ item, onDone }: Body<'match'>) {
  const sides = useMemo(() => ({ ja: shuffle(item.pairs), zh: shuffle(item.pairs) }), [item])
  const [held, setHeld] = useState<{ side: 'ja' | 'zh'; id: string } | null>(null)
  const [found, setFound] = useState<string[]>([])
  const [bad, setBad] = useState<{ ja: string; zh: string } | null>(null)
  const slips = useRef(0)

  function tap(side: 'ja' | 'zh', id: string) {
    if (side === 'ja') void playOnce(item.pairs.find(p => p.id === id)!.audio)
    setBad(null)
    if (!held || held.side === side) { setHeld(held?.id === id ? null : { side, id }); return }
    setHeld(null)
    if (held.id !== id) { slips.current++; sfx('wrong'); setBad(side === 'zh' ? { ja: held.id, zh: id } : { ja: id, zh: held.id }); return }
    const all = [...found, id]
    setFound(all)
    if (all.length < item.pairs.length) sfx('pair', all.length)
    if (all.length === item.pairs.length) onDone(slips.current === 0)
  }
  const key = (side: 'ja' | 'zh', id: string, label: ReactNode) => {
    const ok = found.includes(id), wrong = bad?.[side] === id
    return <button key={side + id} className={`choice ${ok ? 'right' : wrong ? 'wrong' : ''}`} disabled={ok} aria-pressed={held?.side === side && held.id === id} onClick={() => tap(side, id)}>
      {label}{(ok || wrong) && <Mark ok={ok} />}</button>
  }
  return <>
    <h2>配对</h2>
    <p className="small muted" role="status">{bad ? '这两个不是一对，再试试。' : '两边各点一个，连成一对。'}</p>
    <div className="match">
      <div className="stack">{sides.ja.map(p => key('ja', p.id, <Ja inline text={p.ja} />))}</div>
      <div className="stack">{sides.zh.map(p => key('zh', p.id, <span>{p.zh}</span>))}</div>
    </div>
  </>
}

function Listen({ item, done, onDone, onNoAudio }: Body<'listen'>) {
  const [picked, setPicked] = useState(-1)
  const { pics } = item
  return <>
    <h2>{pics ? '点出对的图' : item.script ? '听到的是哪个？' : '听到的是什么意思？'}</h2>
    <div className={pics ? 'ask' : 'stack'}><AudioButton src={item.audio} label="播放录音" big auto onFail={onNoAudio} />{pics && <Ja text={item.ja} />}</div>
    <div className={pics ? 'choices short pics' : item.script ? 'choices short' : 'choices'}>
      {item.choices.map((text, i) => {
        const mark = !done ? '' : i === item.answer ? 'right' : i === picked ? 'wrong' : ''
        return <button key={i} className={`choice ${mark}`} disabled={done} aria-label={`选项 ${i + 1}：${text}${mark === 'right' ? '，正确答案' : mark ? '，答错了' : ''}`}
          onClick={() => { setPicked(i); onDone(i === item.answer) }}>
          {pics ? <WordPic id={pics[i]} size={72} /> : <><span className="n num">{i + 1}</span><span lang={item.script && 'ja'}>{text}</span></>}{mark && <Mark ok={mark === 'right'} />}
        </button>
      })}
    </div>
  </>
}

function Tiles({ item, done, onDone, onNoAudio }: Body<'spell' | 'order'>) {
  /** 选了哪几块，按先后 */
  const [used, setUsed] = useState<number[]>([])
  const order = item.kind === 'order'
  const text = used.map(i => plain(item.tiles[i])).join('|')
  const tile = (i: number, onClick: () => void) => <button key={i} className="btn tile" disabled={done} onClick={onClick}><Ja inline text={item.tiles[i]} /></button>
  return <>
    <h2>{order ? '照听到的排成句子' : '听一听，拼出来'}</h2>
    <AudioButton src={item.audio} label="播放录音" big auto onFail={onNoAudio} />
    <p>{item.zh}</p>
    <div className="slots" role="group" aria-label="你的答案">{used.length ? used.map(i => tile(i, () => setUsed(used.filter(x => x !== i)))) : <span className="small muted">点下面的{order ? '词' : '假名'}放进来，再点一下拿走</span>}</div>
    <div className="bank" role="group" aria-label={order ? '可以选的词' : '可以选的假名'}>{item.tiles.map((_, i) => (used.includes(i) ? <span key={i} className="btn tile gone" aria-hidden="true"><Ja inline text={item.tiles[i]} /></span> : tile(i, () => setUsed([...used, i]))))}</div>
    {!done && <button className="btn green" disabled={!used.length || (order && used.length < item.tiles.length)} onClick={() => onDone(text === item.answer.map(plain).join('|'))}>检查</button>}
  </>
}
