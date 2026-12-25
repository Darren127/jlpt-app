import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import type { Kana } from '../../content/types'
import { kanaQuestions, PASS_KANA, PASS_LESSON, shuffle } from '../../core/quiz'
import { newCard } from '../../core/srs'
import { dayKey } from '../../core/today'
import { keepOffline, kanaAudio, playOnce } from '../audio'
import { AudioButton } from '../components/AudioButton'
import { Notice, Study } from '../components/Bits'
import { Segmented } from '../components/Segmented'
import { Quiz } from '../components/Quiz'
import { Mixed } from '../components/Ja'
import { Peek, StampProgress } from '../components/Scenes'
import { Top } from '../components/Scenery'
import { StrokeOrder } from '../components/StrokeOrder'
import { addToday, go, type Content } from '../hooks'
import { KANA_LESSON_INFO, KANA_MARK } from '../kanaLessons'
import { useStore } from '../store'
import { Missing } from './Learn'
import { lightUp, usePassed } from '../plan'

export function KanaLesson({ c, no }: { c: Content; no: number }) {
  const { snap, latest, save } = useStore()
  const info = KANA_LESSON_INFO[no - 1]
  const items = useMemo(() => c.kana.filter(k => k.lesson === no), [c, no])
  const id = `kana-${no}`, key = `step-${id}`
  const [at, setAt] = useState(() => latest().sessions.find(s => s.key === key)?.index ?? 0)
  const done = snap.lessons.find(s => s.lessonId === id)?.blocksDone === 4
  useEffect(() => { void keepOffline(kanaAudio(c.kana.filter(k => k.lesson === no || k.lesson === no + 1))) }, [c, no])
  if (!info) return <Missing />

  function next() {
    const s = latest(), now = new Date()
    if (at < items.length) {
      setAt(at + 1)
      if (!done) save({ sessions: [{ key, index: at + 1, answers: [], questionIds: [], updatedAt: now.toISOString() }] })
      return
    }
    if (!done) {
      const have = new Set(s.cards.map(x => x.id))
      save({
        cards: items.filter(k => !k.special && !have.has(k.id)).map(k => newCard(k.id, now)),
        lessons: [{ lessonId: id, blocksDone: 4, passed: false, bestScore: null }],
        log: [addToday(s.log, { kana: 1 }, now)], dropSessions: [key],
      })
    }
    go(`kana-quiz/${no}`)
  }
  const k = items[at - 1]
  return (
    <Study title={`五十音第 ${no} 课`} at={at} of={items.length + 1}
      foot={<>{at > 0 && <button className="btn" onClick={() => setAt(at - 1)}>上一个</button>}
        <button className="btn main" onClick={next}>{at === 0 ? '开始' : at === items.length ? '做小测验' : '下一个'}</button></>}>
      {!k ? <div className="stack turn-in"><div className="face print"><Peek n={no} /><h2><Mixed text={info.title} /></h2><KanaSet items={items} /></div>
        <p className="pre"><Mixed text={info.note} /></p><p className="muted">共 {items.length} 个。先听，再跟着念，再看笔顺。</p></div>
        : <div className="stack turn-in" key={k.id}><div className="face print"><Peek n={at} />
          <StrokeOrder text={k.char} tools={<AudioButton src={k.audio} label="听发音" big auto />}><p className="romaji">{k.special ? (k.char === 'ー' ? '长音' : '停一拍') : k.romaji}</p></StrokeOrder>
          </div><div className="card row">
            <p className="grow"><span lang="ja" className="ja">{k.example.ja}</span>　{k.example.zh}</p>
            <AudioButton src={k.example.audio} label="听例词" />
          </div>
        </div>}
    </Study>
  )
}

/** 这一课要学的假名，像五十音图那样按 a i u e o 排好 */
function KanaSet({ items }: { items: Kana[] }) {
  const pairs = items.some(k => k.char.length > 1)
  return <ul className="kana-set" lang="ja" aria-hidden="true" style={{ '--c': pairs ? 6 : 5 } as CSSProperties}>
    {items.map(k => <li key={k.id} style={pairs ? undefined : { gridColumnStart: 'aiueo'.indexOf(k.romaji.at(-1)!) + 1 || 1 }}>{k.char}</li>)}</ul>
}

export function KanaQuiz({ c, no }: { c: Content; no: number }) {
  const { snap, latest } = useStore()
  const passed = usePassed()
  const id = `kana-${no}`
  const [questions] = useState(() => kanaQuestions(c.kana.filter(k => k.lesson === no), c.kana.filter(k => k.lesson <= no)))
  const state = snap.lessons.find(s => s.lessonId === id)
  if (!KANA_LESSON_INFO[no - 1]) return <Missing />
  if (state?.blocksDone !== 4) return <Study title={`五十音第 ${no} 课测验`} foot={<a className="btn main" href={`#/kana/${no}`}>先学这一课</a>}><Notice><p>学完这一课再来做测验。</p></Notice></Study>
  return <Quiz sessionKey={`quiz-${id}`} title={`五十音第 ${no} 课测验`} questions={questions} keepQuestions pass={PASS_LESSON} stamp={KANA_MARK[no - 1]} lessonId={id} reward={<StampProgress lessonId={id} passed={passed} />}
    onPass={ratio => {
      const s = latest().lessons.find(x => x.lessonId === id)!
      if (!s.passed) lightUp(id)
      return { lessons: [{ ...s, passed: true, ...(!s.passed && { passedAt: dayKey(new Date()) }), bestScore: Math.max(s.bestScore ?? 0, ratio) }] }
    }}
    onDone={() => go('today')} doneLabel="回到地图" />
}

/** 毕业测验：平假名、片假名各 20 题。已经会的人可以直接考。 */
export function KanaTest({ c }: { c: Content }) {
  const [round, setRound] = useState(0)
  return <KanaTestRound key={round} c={c} again={() => setRound(round + 1)} />
}
function KanaTestRound({ c, again }: { c: Content; again: () => void }) {
  const { latest } = useStore()
  const [questions] = useState(() => {
    const pick = (s: string) => shuffle(c.kana.filter(k => k.script === s && !k.special)).slice(0, 20)
    return kanaQuestions([...pick('hira'), ...pick('kata')], c.kana)
  })
  useEffect(() => { void keepOffline(kanaAudio(c.kana)) }, [c])
  return <Quiz sessionKey="kana-test" title="五十音毕业测验" questions={questions} keepQuestions pass={PASS_KANA} stamp="卒" lessonId="kana-10" retry="fresh" onRestart={again}
    onPass={() => ({ settings: { ...latest().settings, kanaPassed: true } })} onDone={() => go('today')} doneLabel="进入 N5" />
}

export function KanaChart({ c }: { c: Content }) {
  const [script, setScript] = useState<'hira' | 'kata'>('hira')
  const items = c.kana.filter(k => k.script === script && !k.special)
  return <>
    <Top title="五十音图" station="hiragana" back={['practice', '复习']} />
    <Segmented name="script" legend="选择假名" value={script} onChange={setScript} options={[['hira', '平假名'], ['kata', '片假名']]} />
    <p className="muted">点一下听发音。</p>
    <div className="chart">{items.map(k => <ChartKey key={k.id} src={k.audio} char={k.char} romaji={k.romaji} />)}</div>
  </>
}
function ChartKey({ src, char, romaji }: { src: string; char: string; romaji: string }) {
  const [failed, set] = useState(false)
  return <button onClick={() => { playOnce(src).then(ok => set(!ok)) }}><span lang="ja">{char}</span><small>{failed ? '重试' : romaji}</small></button>
}
