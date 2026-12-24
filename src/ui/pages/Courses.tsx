import { Notice, Study } from '../components/Bits'
import { Daruma } from '../components/Daruma'
import { Icon } from '../components/Icon'
import { Hana, Squares } from '../components/Hana'
import { FuriganaContext, furiganaFor, Mixed } from '../components/Ja'
import { go, useDay, type Content } from '../hooks'
import { KANA_LESSON_INFO } from '../kanaLessons'
import { useStore } from '../store'
import { AudioButton } from '../components/AudioButton'
import { GrammarBody, KanjiReadings, Missing, PassageText } from './Learn'
import { currentPlan } from './Today'

/** 弯路上每一站往右偏多少（像素） */
const BEND = [0, 56, 112, 56]
interface Stop { id: string; to: string; no: number; title: string }

/** 关卡路线：一课一站，走过的开红花，达摩站在正在学的那一站 */
function Path({ stops, status, label }: { stops: Stop[]; status: (id: string) => string | null; label: string }) {
  return <ol className="path" aria-label={label}>{stops.map((s, i) => {
    const st = status(s.id), passed = st === '已通过', now = st === '正在学'
    const x = BEND[i % 4], turn = BEND[(i + 1) % 4] - x
    const inside = <>
      <span className="stop num">{passed && <Hana />}<span>{s.no}</span></span>
      <span className="grow"><Mixed text={s.title} /><br /><span className="small muted">{st ?? '未解锁'}</span></span>
      {now ? <Daruma size={56} /> : !st && <Icon name="lock" />}
    </>
    return <li key={s.id} className={passed ? 'done' : now ? 'now' : st ? 'seen' : 'locked'} style={{ '--x': `${x}px` } as React.CSSProperties}>
      {i + 1 < stops.length && <svg className={turn < 0 ? 'road back' : 'road'} viewBox="0 0 56 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0C0 50 56 50 56 100" vectorEffect="non-scaling-stroke" /></svg>}
      {st ? <a href={`#/${s.to}`} aria-current={now ? 'step' : undefined}>{inside}</a> : <div className="item">{inside}</div>}
    </li>
  })}</ol>
}

export function Courses({ c }: { c: Content }) {
  const { snap } = useStore()
  useDay()
  const plan = currentPlan(c, snap)
  const { kanaPassed } = snap.settings
  const status = (id: string) => {
    const s = snap.lessons.find(s => s.lessonId === id)
    return s?.passed || (kanaPassed && id.startsWith('kana-')) ? '已通过' : id === plan.lessonId ? '正在学' : s ? '学过' : null
  }
  const kana = <Path label="五十音的路线" status={status} stops={KANA_LESSON_INFO.map((k, i) => ({ id: `kana-${i + 1}`, to: `kana/${i + 1}`, no: i + 1, title: k.title }))} />
  const chart = <a className="btn" href="#/kana-chart">五十音图</a>
  return <>
    <h1>课程</h1>
    <ul className="levels" aria-label="级别">
      {['五十音', 'N5', 'N4', 'N3', 'N2', 'N1'].map((l, i) => <li key={l} aria-current={i === +kanaPassed ? 'step' : undefined}>{l}</li>)}
    </ul>
    {kanaPassed ? <section className="stack">
      <details className="fold"><summary><h2>五十音</h2><span className="small muted">已通过，点开回看</span></summary>{kana}</details>
      {chart}
    </section> : <section className="stack">
      <h2>五十音</h2>
      <Notice><p>已经会五十音？可以直接考毕业测验，答对 90% 就进入 N5。</p><a className="btn" href="#/kana-test">直接考测验</a></Notice>
      {kana}{chart}
    </section>}
    <section className="stack">
      <h2>N5</h2>
      <Path label="N5 的路线" status={status} stops={c.pack.lessons.map(l => ({ id: l.id, to: `lesson/${l.id}`, no: l.no, title: l.title }))} />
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
