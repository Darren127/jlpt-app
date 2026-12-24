import { Notice, Study } from '../components/Bits'
import { Icon } from '../components/Icon'
import { Hana, Squares } from '../components/Hana'
import { FuriganaContext, furiganaFor, Mixed } from '../components/Ja'
import { go, useDay, type Content } from '../hooks'
import { KANA_LESSON_INFO } from '../kanaLessons'
import { useStore } from '../store'
import { AudioButton } from '../components/AudioButton'
import { GrammarBody, KanjiReadings, Missing, PassageText } from './Learn'
import { currentPlan } from './Today'

export function Courses({ c }: { c: Content }) {
  const { snap } = useStore()
  useDay()
  const plan = currentPlan(c, snap)
  const state = (id: string) => snap.lessons.find(s => s.lessonId === id)
  const status = (id: string) => {
    const s = state(id)
    return s?.passed ? '已通过' : id === plan.lessonId ? '正在学' : s ? '学过' : null
  }
  const Row = ({ id, to, no, title }: { id: string; to: string; no: number; title: string }) => {
    const st = status(id)
    const mark = <span className="lesson-no num">{state(id)?.passed && <Hana />}<span>{no}</span></span>
    return <li className={st === '正在学' ? 'now' : undefined}>{st ? <a href={`#/${to}`}>{mark}<span className="grow"><Mixed text={title} /></span><span className="small muted">{st}</span><Icon name="next" /></a>
      : <div className="item muted">{mark}<span className="grow"><Mixed text={title} /></span><span className="small">未解锁</span><Icon name="lock" /></div>}</li>
  }
  return <>
    <h1>课程</h1>
    <ul className="levels" aria-label="级别">
      {['五十音', 'N5', 'N4', 'N3', 'N2', 'N1'].map((l, i) => <li key={l} aria-current={i === +snap.settings.kanaPassed ? 'step' : undefined}>{l}</li>)}
    </ul>
    <section className="stack">
      <h2>五十音</h2>
      {!snap.settings.kanaPassed && <Notice><p>已经会五十音？可以直接考毕业测验，答对 90% 就进入 N5。</p><a className="btn" href="#/kana-test">直接考测验</a></Notice>}
      <ul className="list">
        {KANA_LESSON_INFO.map((k, i) => snap.settings.kanaPassed
          ? <li key={i}><a href={`#/kana/${i + 1}`}><span className="lesson-no num"><Hana /><span>{i + 1}</span></span><span className="grow"><Mixed text={k.title} /></span><Icon name="next" /></a></li>
          : <Row key={i} id={`kana-${i + 1}`} to={`kana/${i + 1}`} no={i + 1} title={k.title} />)}
        <li><a href="#/kana-chart"><span className="grow">五十音图</span><Icon name="next" /></a></li>
      </ul>
    </section>
    <section className="stack">
      <h2>N5</h2>
      <ul className="list">{c.pack.lessons.map(l => <Row key={l.id} id={l.id} to={`lesson/${l.id}`} no={l.no} title={l.title} />)}</ul>
      <p className="small muted">现在有 {c.pack.lessons.length} 课，全部约 50 课，会陆续加入。</p>
    </section>
    <section className="stack">
      <h2>N4 – N1</h2>
      <ul className="list">{['N4', 'N3', 'N2', 'N1'].map(n => <li key={n} className="item muted"><span className="grow">{n}</span><span className="small">准备中</span></li>)}</ul>
    </section>
  </>
}

/** 回看一课：只列出已经学过的内容 */
export function LessonPage({ c, id }: { c: Content; id: string }) {
  const { snap } = useStore()
  useDay()
  const l = c.pack.lessons.find(x => x.id === id)
  if (!l) return <Missing />
  const plan = currentPlan(c, snap)
  const s = snap.lessons.find(x => x.lessonId === id)
  const done = s?.blocksDone ?? 0
  const foot = plan.lessonId !== id ? undefined
    : plan.testPending ? <a className="btn main" href={`#/test/${id}`}>做测验</a>
      : plan.blocks ? <a className="btn main" href={`#/learn/${id}`}>{done ? '继续学' : '开始学'}</a> : undefined
  return <FuriganaContext value={furiganaFor(snap.settings.furigana, l.no)}>
    <Study title={`第 ${l.no} 课：${l.title}`} back="courses" foot={foot}>
      {done === 0 && <Notice><p>还没开始学。这一课有 16 个词、2 个汉字、{l.grammarIds.length} 个语法点。</p></Notice>}
      {done > 0 && <section className="stack"><h2>单词</h2><ul className="list">
        {l.wordIds.slice(0, done * 4).map(c.word).map(w => <li key={w.id} className="item">
          <span className="grow"><span lang="ja">{w.surface}{w.reading !== w.surface && `（${w.reading}）`}</span><br /><span className="small muted">{w.meaning}</span></span>
          <AudioButton src={w.audio} label={`听「${w.surface}」`} /></li>)}
      </ul></section>}
      {l.grammarIds.slice(0, done >= 4 ? undefined : done >= 2 ? 1 : 0).map(g => <GrammarBody key={g} g={c.grammar(g)} />)}
      {l.kanjiIds.slice(0, done >= 4 ? undefined : done >= 2 ? 1 : 0).map(k => <section key={k} className="stack"><Squares text={c.kanji(k).char} /><KanjiReadings k={c.kanji(k)} c={c} /></section>)}
      {done === 4 && <section className="stack"><h2>{l.passage.kind === 'reading' ? '阅读' : '听力'}</h2><PassageText lesson={l} showText /><p className="pre">{l.passage.zh}</p></section>}
      {s?.passed && <button className="btn" onClick={() => go(`test/${id}`)}>再做一次测验</button>}
    </Study>
  </FuriganaContext>
}

export function Mock() {
  return <>
    <h1>模拟考</h1>
    <Notice><p><strong>N5 课程完成后开放</strong></p><p>会有两套计时模拟考：文字词汇 20 分钟、语法与阅读 40 分钟、听力 30 分钟，每道错题都有中文解析。</p></Notice>
  </>
}
