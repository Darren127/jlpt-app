import { useEffect, type ReactNode } from 'react'
import { planToday } from '../../core/today'
import { streak } from '../../core/streak'
import { N5_STATIONS, n5Done, passedSet, stamped, STATIONS, stationOf, walked } from '../../core/trip'
import { backupDue } from '../../data/backup'
import { FLOWER, Art, Seal } from '../components/Scenes'
import { landscape } from '../art/svg'
import { Notice, Progress } from '../components/Bits'
import { Daruma } from '../components/Daruma'
import { Icon } from '../components/Icon'
import { Mixed } from '../components/Ja'
import { StreakStrip } from '../components/StreakStrip'
import { InstallHint } from '../InstallGuide'
import { useDay, type Content } from '../hooks'
import { KANA_LESSON_INFO } from '../kanaLessons'
import { useStore } from '../store'
import { canPlay } from './Game'

export function currentPlan(c: Content, snap: ReturnType<typeof useStore>['snap'], now = new Date()) {
  return planToday({
    cards: snap.cards, lessonIds: c.pack.lessons.map(l => l.id), kanaPassed: snap.settings.kanaPassed,
    states: snap.lessons, log: snap.log, minutes: snap.settings.minutes, now,
  })
}
export function usePassed(): Set<string> {
  const { snap } = useStore()
  return passedSet(snap.lessons, snap.settings.kanaPassed)
}

/** 每一站的位置（在 390×600 的风景里），从近到远，越远越小 */
const SPOTS = [[122, 512, 42], [214, 477, 32], [292, 422, 30], [220, 391, 27], [153, 354, 27], [258, 300, 26]]
const spots = (n: number) => (n === 6 ? SPOTS : n === 4 ? [0, 2, 4, 5].map(i => SPOTS[i]) : SPOTS.filter((_, i) => i !== 3))

/** 首页：现在这一站的地图。no 是要看的站；不给就是达摩所在的站。 */
export function Trip({ c, no, update }: { c: Content; no?: number; update?: ReactNode }) {
  const { snap } = useStore()
  const passed = usePassed()
  useDay()
  const now = new Date()
  const plan = currentPlan(c, snap, now)
  const { minutes, kanaPassed } = snap.settings
  const all = done(passed)
  const last = kanaPassed ? c.pack.lessons.at(-1)!.id : 'kana-10' // 学完了，或者等毕业测验：站在最后一课
  const here = stationOf(plan.lessonId && plan.lessonId !== 'kana-test' ? plan.lessonId : last)!
  const s = (no && STATIONS[no - 1]) || here
  const at = plan.lessonId && s.ids.includes(plan.lessonId) ? plan.lessonId : s === here ? last : null
  const places = spots(s.ids.length)
  // 屏幕矮的时候卡片会盖住达摩，往上推一点让它露出来
  useEffect(() => {
    const stone = document.querySelector('.map [aria-current]'), card = document.querySelector('.trip-card')
    const hidden = stone && card ? stone.getBoundingClientRect().bottom - card.getBoundingClientRect().top : 0
    if (hidden > 0) window.scrollBy(0, hidden + 8)
  }, [at])
  const name = (id: string) => (s.kana ? KANA_LESSON_INFO[+id.slice(5) - 1].title : c.pack.lessons.find(l => l.id === id)?.title)

  return <>
    {(update || (backupDue(snap.settings, now) && snap.cards.length > 0)) && <div className="trip-top">{update}
      {backupDue(snap.settings, now) && snap.cards.length > 0 && <Notice kind="warn">
        <p>已经超过 7 天没有备份。学习记录只存在这台设备里，建议备份一份。</p><a className="btn" href="#/me">去备份</a></Notice>}</div>}
    <div className="map">
      <Art w={390} h={600} svg={landscape(s.id)} />
      <header>
        <div className="row">
          <a className="pill" href="#/practice" aria-label={`连续学了 ${streak(snap.log, now)} 天，看打卡记录`}><Flame /><b className="num">{streak(snap.log, now)} 天</b></a>
          <a className="pill" href="#/album" aria-label={`印章 ${N5_STATIONS.filter(x => stamped(x, passed)).length} 枚，共 10 枚，打开印章册`}><Icon name="seal" /><b className="num">{N5_STATIONS.filter(x => stamped(x, passed)).length} / 10</b></a>
        </div>
        <h1>{s.kana ? s.zh : `第 ${N5_STATIONS.indexOf(s) + 1} 站：${s.zh}`}</h1>
        <p>{stamped(s, passed) ? '印章已经盖好了' : <>再过 {s.ids.length - walked(s, passed)} 课，盖{s.zh}的印章</>}</p>
      </header>
      <ol aria-label={`${s.zh}的路线`}>{s.ids.map((id, i) => {
        const [x, y, r] = places[i]
        const ok = passed.has(id), now = id === at, seen = snap.lessons.some(l => l.lessonId === id), title = name(id)
        const n = s.from + i, st = ok ? '已通过' : now ? '正在学' : seen ? '学过' : title ? '未解锁' : '还没做好'
        const stone = <>
          <svg viewBox="0 0 100 84" aria-hidden="true"><ellipse cx="50" cy="48" rx="49" ry="35" className="side" /><ellipse cx="50" cy="37" rx="49" ry="36" className="top" />
            {ok && <g transform="translate(16 3) scale(.68)" dangerouslySetInnerHTML={{ __html: FLOWER }} />}<text x="50" y="49" textAnchor="middle">{n}</text></svg>
          {now && <span className="walker"><Daruma mood="happy" done={all} /></span>}
        </>
        const label = `第 ${n} 课${title ? `：${title}` : ''}，${st}`
        return <li key={id} className={now && !ok ? 'now' : ok ? 'done' : seen ? 'seen' : 'locked'} style={{ left: `${(x / 390) * 100}%`, top: `${(y / 600) * 100}%`, width: `${((r * 2) / 390) * 100}%` }}>
          {ok || now || seen ? <a href={`#/${s.kana ? `kana/${n}` : `lesson/${id}`}`} aria-label={label} aria-current={now ? 'step' : undefined}>{stone}</a> : <span role="img" aria-label={label}>{stone}</span>}
        </li>
      })}</ol>
    </div>
    {s === here ? <Card c={c} plan={plan} minutes={minutes} /> : <section className="trip-card"><h2>第 {s.from}–{s.to} 课</h2>
      <p className="small muted">{s.ids.some(name) ? '点走过的石头，可以回看那一课。' : '这一站的课还没做好，会陆续加入。'}</p>
      <a className="btn main" href="#/today">回到达摩身边</a></section>}
    <div className="trip-top"><InstallHint /></div>
  </>
}
const done = n5Done
const Flame = () => <svg viewBox="0 0 22 24" width="20" height="22" aria-hidden="true"><path d="M11 1C13 7 20 9 20 16A9 7.5 0 0 1 2 16C2 12 5 11 6 7 8 8 9 10 9 11 11 9 12 5 11 1Z" fill="#F0702E" /><path d="M11 12C12 15 15 15 15 18.5A4 3.6 0 0 1 7 18.5C7 16 10 15 11 12Z" fill="#FFD766" /></svg>

/** 今天要做的事 */
function Card({ c, plan, minutes }: { c: Content; plan: ReturnType<typeof currentPlan>; minutes: number }) {
  const { snap } = useStore()
  const lesson = c.pack.lessons.find(l => l.id === plan.lessonId)
  const kanaNo = plan.lessonId?.match(/^kana-(\d+)$/)?.[1]
  const fresh = snap.log.length === 0 && snap.lessons.length === 0
  const learn = plan.blocks > 0 && (kanaNo || lesson)
  const lessonName = kanaNo ? <>第 {kanaNo} 课：<Mixed text={KANA_LESSON_INFO[+kanaNo - 1].title} /></> : <>第 {lesson?.no} 课：{lesson?.title}</>
  const testName = plan.lessonId === 'kana-test' ? '五十音毕业测验' : `第 ${kanaNo ?? lesson?.no} 课测验`
  const steps: { key: string; title: ReactNode; to: string; go: string }[] = []
  if (plan.reviewIds.length) steps.push({ key: 'review', title: <>复习 {plan.reviewIds.length} 个</>, to: 'review', go: '开始复习' })
  if (learn) steps.push({ key: 'learn', title: lessonName, to: kanaNo ? `kana/${kanaNo}` : `learn/${lesson!.id}`, go: '出发' })
  if (plan.testPending) steps.push({ key: 'test', title: testName, to: plan.lessonId === 'kana-test' ? 'kana-test' : kanaNo ? `kana-quiz/${kanaNo}` : `test/${plan.lessonId}`, go: '开始测验' })
  const [first, second] = steps
  const play = canPlay(c, snap)
  return <section className="trip-card">
    {plan.paused && <p className="small">待复习的比较多，今天先复习，不上新课。明天再继续。</p>}
    {first ? <>
      <h2>{first.title}</h2>
      {second ? <p className="small muted">然后：{second.title}</p> : first.key === 'learn' ? <p className="small muted">{lesson ? `新学 ${plan.blocks * 4} 个词` : fresh ? `从零开始，先学五十音。每天约 ${minutes} 分钟。` : '学完做个小测验'}</p> : null}
      <div className="row">{play && <a className="btn" href="#/game">闯关</a>}<a className="btn main grow" href={`#/${first.to}`}>{first.go}</a></div>
    </> : <>
      <h2>今天的学习完成了。</h2>
      <p className="small muted">{plan.lessonId === null ? '现有的课都学完了。继续每天复习，后面的课做好后会出现在地图上。' : '明天继续。睡一觉再复习，记得更牢。'}</p>
      {play && <a className="btn main" href="#/game">再来一局闯关</a>}
    </>}
    {!snap.settings.kanaPassed && plan.lessonId !== 'kana-test' && <a className="btn plain small" href="#/kana-test">已经会五十音？直接考测验</a>}
  </section>
}

/** 印章册 */
export function Album({ c }: { c: Content }) {
  const passed = usePassed(), all = n5Done(passed)
  const { snap } = useStore()
  const plan = currentPlan(c, snap)
  const here = plan.lessonId ? stationOf(plan.lessonId) : undefined
  const Page = ({ list, label }: { list: typeof STATIONS; label: string }) => <ol className="album" aria-label={label}>{list.map(s => {
    const got = stamped(s, passed)
    return <li key={s.id}><a href={`#/today/${STATIONS.indexOf(s) + 1}`}><Seal s={s} got={got} now={s === here} /><strong>{s.zh}</strong>
      <span className="small muted">{got ? '盖好了' : s === here ? `正在走 ${walked(s, passed)} / ${s.ids.length}` : `第 ${s.from}–${s.to} 课`}</span></a></li>
  })}</ol>
  return <>
    <h1>印章册</h1>
    <div className="row wish"><Daruma mood={all ? 'party' : 'happy'} done={all} /><p>{all ? 'N5 的十枚印章集满了，愿望实现了！' : '从东京走到广岛，集满 10 枚，就画上达摩的另一只眼。'}</p></div>
    <section className="stack"><h2>N5</h2><Page list={N5_STATIONS} label="N5 的印章" /><p className="small muted">现在有 {c.pack.lessons.length} 课，全部约 50 课，会陆续加入。走到广岛以后，还有两套模拟考。</p></section>
    <section className="stack"><h2>出发前：五十音</h2><Page list={STATIONS.filter(s => s.kana)} label="五十音的印章" /></section>
    <section className="stack"><h2>以后的旅行</h2><ul className="list">{['N4', 'N3', 'N2', 'N1'].map(n => <li key={n} className="item muted"><span className="grow">{n}</span><span className="small">准备中</span></li>)}</ul></section>
  </>
}

/** N5 全部课程完成后的规模（设计文档第 4 节） */
const N5 = { vocab: 800, grammar: 80, reading: 25, listening: 25 }

/** 复习、闯关、打卡和进度 */
export function Practice({ c }: { c: Content }) {
  const { snap } = useStore()
  const passed = usePassed()
  useDay()
  const plan = currentPlan(c, snap)
  const count = (p: string) => snap.cards.filter(x => x.id.startsWith(p)).length
  const passages = (kind: string) => c.pack.lessons.filter(l => l.passage.kind === kind && passed.has(l.id)).length
  const skills = [
    ['文字词汇', count('n5-w'), N5.vocab, '词'], ['语法', count('n5-g'), N5.grammar, '个'],
    ['阅读', passages('reading'), N5.reading, '篇'], ['听力', passages('listening'), N5.listening, '段'],
  ] as const
  return <>
    <h1>复习</h1>
    <StreakStrip now={new Date()} done={n5Done(passed)} />
    <section className="stack">
      {plan.reviewIds.length ? <a className="btn main" href="#/review">复习 {plan.reviewIds.length} 个</a> : <Notice kind="good"><p>现在没有要复习的内容。</p></Notice>}
      {canPlay(c, snap) && <a className="btn green" href="#/game">玩一局闯关</a>}
    </section>
    <ul className="list">
      <li><a href="#/kana-chart"><span className="grow">五十音图</span><Icon name="next" /></a></li>
      <li><a href="#/mock"><span className="grow">模拟考</span><Icon name="next" /></a></li>
    </ul>
    {snap.settings.kanaPassed && <section className="stack"><h2>N5 进度</h2><div className="skills">
      {skills.map(([name, n, max, unit]) => <div key={name} style={{ display: 'contents' }}><span>{name}</span><Progress value={n} max={max} label={name} /><span className="small muted num">{n} / {max} {unit}</span></div>)}
    </div></section>}
  </>
}
