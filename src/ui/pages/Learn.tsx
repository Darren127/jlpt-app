import { useEffect, useState, type ReactNode } from 'react'
import type { Grammar, Kanji, Lesson, Word } from '../../content/types'
import { PASS_LESSON } from '../../core/quiz'
import { newCard } from '../../core/srs'
import { dayKey } from '../../core/today'
import type { Patch } from '../../data/db'
import { PICS } from '../art/pics'
import { keepOffline, lessonAudio } from '../audio'
import { AudioButton } from '../components/AudioButton'
import { Daruma } from '../components/Daruma'
import { ExampleRow, Notice, ReportButton, Study } from '../components/Bits'
import { FuriganaContext, furiganaFor, Gloss, Ja, Mixed } from '../components/Ja'
import { Peek, StampProgress, WordPic } from '../components/Scenes'
import { Quiz } from '../components/Quiz'
import { Squares } from '../components/Hana'
import { StrokeOrder } from '../components/StrokeOrder'
import { addToday, go, type Content } from '../hooks'
import { useStore } from '../store'
import { currentPlan, lightUp, usePassed } from '../plan'

/** 读音和意思 */
export const WordMeaning = ({ w }: { w: Word }) => <>
  {w.reading !== w.surface && <p lang="ja" className="yomi">{w.reading}</p>}
  <h2 className="mean">{w.meaning}</h2>
  {w.masu && <p className="muted">ます形：<span lang="ja">{w.masu}</span></p>}
</>
/** 陷阱和例句 */
export const WordMore = ({ w }: { w: Word }) => <>
  {w.trap && <Notice kind="warn"><p><span className="tag warn">陷阱</span></p><p><Mixed text={w.trap} /></p></Notice>}
  <div className="card"><ExampleRow e={w.example} /></div>
</>

export function KanjiReadings({ k, c }: { k: Kanji; c: Content }) {
  return (
    <div className="stack">
      <h2 className="mean">{k.meaning}</h2>
      <div className="card stack">
        <p>音读：<span lang="ja">{k.on.join('、')}</span></p>
        {k.kun.length > 0 && <p>训读：<span lang="ja">{k.kun.join('、')}</span></p>}
      </div>
      <h3>用到它的词</h3>
      <ul className="list">{k.wordIds.map(c.word).map(w => <li key={w.id} className="item"><span lang="ja" className="grow">{w.surface}（{w.reading}）</span><span className="muted">{w.meaning}</span></li>)}</ul>
    </div>
  )
}

export function GrammarBody({ g }: { g: Grammar }) {
  return (
    <div className="stack">
      <h2><Mixed text={g.title} /></h2>
      <p className="form"><strong lang="ja">{g.form}</strong></p>
      <p className="pre"><Mixed text={g.explain} /></p>
      <h3>例句</h3>
      <ul className="list">{g.examples.map(e => <li key={e.audio} className="item"><ExampleRow e={e} /></li>)}</ul>
      <Notice kind="warn"><p><strong>容易犯的错</strong></p><p><Mixed text={g.mistake} /></p></Notice>
    </div>
  )
}

export function PassageText({ lesson, showText, onFail }: { lesson: Lesson; showText: boolean; onFail?: () => void }) {
  const p = lesson.passage
  return (
    <section className="card stack">
      {p.audio && <div><AudioButton src={p.audio} label="播放对话" big onFail={onFail} /></div>}
      {showText ? <Ja text={p.text} /> : <p className="muted">先听对话，做完题再看原文。可以多听几遍。</p>}
      <Gloss items={p.gloss} />
    </section>
  )
}

type Step = { kind: 'word'; w: Word } | { kind: 'kanji'; k: Kanji } | { kind: 'grammar'; g: Grammar } | { kind: 'practice' } | { kind: 'passage' }

/** 一课分 4 小段，每段 4 个词。第 2 段末和第 4 段末各有汉字、语法和练习。 */
export function blockSteps(l: Lesson, block: number, c: Content): Step[] {
  const words = l.wordIds.slice(block * 4, block * 4 + 4).map(id => ({ kind: 'word' as const, w: c.word(id) }))
  if (block === 1) return [...words, { kind: 'kanji', k: c.kanji(l.kanjiIds[0]) }, { kind: 'grammar', g: c.grammar(l.grammarIds[0]) }, { kind: 'practice' }]
  if (block === 3) return [...words, ...l.kanjiIds.slice(1).map(id => ({ kind: 'kanji' as const, k: c.kanji(id) })),
    ...l.grammarIds.slice(1).map(id => ({ kind: 'grammar' as const, g: c.grammar(id) })), { kind: 'passage' }]
  return words
}
const itemId = (s: Step) => (s.kind === 'word' ? s.w.id : s.kind === 'kanji' ? s.k.id : s.kind === 'grammar' ? s.g.id : null)

export function Learn({ c, id }: { c: Content; id: string }) {
  const { snap, latest, save } = useStore()
  const lesson = c.pack.lessons.find(l => l.id === id)
  const [allowed] = useState(() => { const p = currentPlan(c, latest()); return p.lessonId === id ? p.blocks : 0 })
  const [first] = useState(() => latest().lessons.find(s => s.lessonId === id)?.blocksDone ?? 0)
  // 练习一做完就记成学完，但画面要停在结果页，所以先记住现在的位置
  const [held, setHeld] = useState<{ block: number; at: number } | null>(null)
  /** 刚学完一小段，后面还有：先停一下，可以闯关 */
  const [rest, setRest] = useState(false)
  const block = held?.block ?? snap.lessons.find(s => s.lessonId === id)?.blocksDone ?? 0
  const key = `step-${id}-${block}`
  const at = held?.at ?? snap.sessions.find(s => s.key === key)?.index ?? 0

  useEffect(() => {
    if (!lesson) return
    const next = c.pack.lessons[lesson.no]
    void keepOffline([...lessonAudio(lesson, c.pack), ...(next ? lessonAudio(next, c.pack) : [])])
  }, [lesson, c])

  if (!lesson) return <Missing />
  const title = `第 ${lesson.no} 课：${lesson.title}`
  const end = first + allowed
  const play = <a className="btn even" href={`#/game/${id}`}>闯关</a>, playMain = <a className="btn main" href={`#/game/${id}`}>闯关</a>
  if (block >= end) {
    const test = block === 4
    return (
      <Study title={title} foot={test
        ? <>{play}<a className="btn main" href={`#/test/${id}`}>做第 {lesson.no} 课测验</a></>
        : <><button className="btn even" onClick={() => go('today')}>回到地图</button>{block > 0 && playMain}</>}>
        <div className="passed rest"><Daruma mood={allowed || test ? 'smile' : 'sleepy'} wear={test ? 'headband' : undefined} size={150} />
          <h2>{allowed ? '今天的新内容学完了。' : test ? '这一课的内容学完了。' : '今天不上新课。'}</h2>
          <p className="muted">{test ? '做完测验，答对 80%，就能点亮这一盏灯。' : '明天先复习，再继续。'}</p></div>
      </Study>
    )
  }
  if (rest && !held) return (
    <Study title={title} foot={<><button className="btn even" onClick={() => setRest(false)}>继续</button>{playMain}</>}>
      <div className="passed rest"><Daruma mood="smile" size={150} /><h2>这一段学完了。</h2><p className="muted">玩一局闯关，把刚学的词用一遍。大约 2 分钟。</p></div>
    </Study>
  )
  const steps = blockSteps(lesson, block, c)
  const step = steps[Math.min(at, steps.length - 1)]

  const moveTo = (index: number): Patch => ({ sessions: [{ key, index, answers: [], questionIds: [], updatedAt: new Date().toISOString() }] })
  const finishQuiz = { onPass: () => { setHeld({ block, at }); return forward() }, onDone: () => setHeld(null) }
  /** 最后一步时，把这一小段标记为学完，并加入复习 */
  function forward(): Patch {
    if (at + 1 < steps.length) return moveTo(at + 1)
    setRest(true)
    const s = latest(), now = new Date()
    const have = new Set(s.cards.map(x => x.id))
    const old = s.lessons.find(x => x.lessonId === id)
    return {
      cards: steps.map(itemId).filter((x): x is string => !!x && !have.has(x)).map(x => newCard(x, now)),
      lessons: [{ lessonId: id, bestScore: old?.bestScore ?? null, passed: old?.passed ?? false, blocksDone: (block + 1) as 1 | 2 | 3 | 4 }],
      log: [addToday(s.log, { blocks: 1 }, now)],
      dropSessions: [key],
    }
  }
  const next = <>{at > 0 && <button className="btn" onClick={() => save(moveTo(at - 1))}>上一个</button>}<button className="btn main" onClick={() => save(forward())}>{at + 1 === steps.length ? '学完这一段' : '下一个'}</button></>
  const pos = { title, at, of: steps.length }

  let body
  if (step.kind === 'word') body = <Study {...pos} foot={next}><div key={step.w.id} className="stack turn-in">
    <div className="face print"><Peek n={at} />{PICS[step.w.id] && <div className="pic-sky"><WordPic id={step.w.id} size={128} /></div>}
      <Squares text={step.w.surface} /><WordMeaning w={step.w} /><AudioButton src={step.w.audio} label="听发音" big auto /></div>
    <WordMore w={step.w} /><ReportButton itemId={step.w.id} /></div></Study>
  else if (step.kind === 'kanji') body = <Study {...pos} foot={next}><div key={step.k.id} className="stack turn-in">
    <div className="face print"><Peek n={at} /><StrokeOrder text={step.k.char} /></div><KanjiReadings k={step.k} c={c} /><ReportButton itemId={step.k.id} /></div></Study>
  else if (step.kind === 'grammar') body = <Study {...pos} foot={next}><div key={step.g.id} className="stack turn-in"><GrammarBody g={step.g} /><ReportButton itemId={step.g.id} /></div></Study>
  else if (step.kind === 'practice') body = <PracticeQuiz key="practice" sessionKey={`practice-${id}`} title="练习" questions={lesson.practice} {...finishQuiz} />
  else body = <PracticeQuiz key="passage" sessionKey={`passage-${id}`} title={lesson.passage.kind === 'reading' ? '阅读' : '听力'} questions={lesson.passage.questions}
    header={onFail => <PassageText lesson={lesson} showText={lesson.passage.kind === 'reading'} onFail={onFail} />}
    after={<section className="stack"><h3>{lesson.passage.kind === 'reading' ? '译文' : '原文和译文'}</h3>
      {lesson.passage.kind === 'listening' && <PassageText lesson={lesson} showText />}<p className="pre">{lesson.passage.zh}</p></section>}
    {...finishQuiz} />

  return <FuriganaContext value={furiganaFor(snap.settings.furigana, lesson.no)}>{body}</FuriganaContext>
}

function PracticeQuiz(p: { sessionKey: string; title: string; questions: Lesson['practice']; header?: (onFail: () => void) => ReactNode; after?: ReactNode; onPass: () => Patch; onDone: () => void }) {
  return <Quiz {...p} pass={0} doneLabel="继续" />
}

export function LessonTest({ c, id }: { c: Content; id: string }) {
  const { snap, latest } = useStore()
  const passed = usePassed()
  const lesson = c.pack.lessons.find(l => l.id === id)
  const state = snap.lessons.find(s => s.lessonId === id)
  if (!lesson) return <Missing />
  if (state?.blocksDone !== 4) return <Study title={`第 ${lesson.no} 课测验`} foot={<button className="btn main" onClick={() => go('today')}>回到地图</button>}><Notice><p>先学完这一课，再来做测验。</p></Notice></Study>
  // 重做错题那几轮的分数不算成绩
  const firstRound = () => !latest().sessions.find(x => x.key === `test-${id}`)?.index
  const keep = (passed: boolean) => (ratio: number): Patch => {
    const s = latest().lessons.find(x => x.lessonId === id)!
    if (passed && !s.passed) lightUp(id)
    return { lessons: [{ ...s, passed: s.passed || passed, ...(passed && !s.passed && { passedAt: dayKey(new Date()) }), bestScore: firstRound() ? Math.max(s.bestScore ?? 0, ratio) : s.bestScore }] }
  }
  return <FuriganaContext value={furiganaFor(snap.settings.furigana, lesson.no)}>
    <Quiz sessionKey={`test-${id}`} title={`第 ${lesson.no} 课测验`} questions={lesson.test} pass={PASS_LESSON} stamp="合" lessonId={id} reward={<StampProgress lessonId={id} passed={passed} />} onPass={keep(true)}
      onFail={keep(false)}
      onDone={() => go('today')} doneLabel="回到地图" />
  </FuriganaContext>
}

export function Missing() {
  return <Study title="找不到这一页" foot={<button className="btn main" onClick={() => go('today')}>回到地图</button>}><p>这个链接对应的内容不存在，或者还没有做好。</p></Study>
}
