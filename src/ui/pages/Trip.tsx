import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { streak } from '../../core/streak'
import { N5_STATIONS, n5Done, stamped, STATIONS, stationOf, walked, type Station } from '../../core/trip'
import { chat, outfit, talk, type Line } from '../../core/voice'
import { backupDue } from '../../data/backup'
import { LAND } from '../art/pen'
import { spotsOf } from '../art/scenes'
import { playOnce } from '../audio'
import { Notice } from '../components/Bits'
import { Daruma } from '../components/Daruma'
import { Icon } from '../components/Icon'
import { Ja, Mixed } from '../components/Ja'
import { Lamp, LampInk, type LampState } from '../components/Lamp'
import { Land, Sky, useLight, Weather } from '../components/Scenery'
import { Tub } from '../components/Scenes'
import { InstallHint } from '../InstallGuide'
import { useDay, type Content } from '../hooks'
import { KANA_LESSON_INFO } from '../kanaLessons'
import { currentPlan, takeLit, usePassed } from '../plan'
import { sfx } from '../sfx'
import { useStore } from '../store'
import { canPlay } from './Game'

const GAP = 80 // 两站之间隔开一点，边上的风景在这里淡入淡出
const KAN = [...'一二三四五六七八九十']
type Plan = ReturnType<typeof currentPlan>
const nameOf = (c: Content, id: string) => (id.startsWith('kana') ? KANA_LESSON_INFO[+id.slice(5) - 1].title : c.pack.lessons.find(l => l.id === id)?.title)
const stationTitle = (s: Station) => (s.kana ? s.zh : `第 ${N5_STATIONS.indexOf(s) + 1} 站：${s.zh}`)

/** 首页：整屏的风景，路边的灯一课一盏。左右滑动看别的站。no 是要看的站；不给就是达摩所在的站。 */
export function Trip({ c, no, update }: { c: Content; no?: number; update?: ReactNode }) {
  const { snap, latest, save } = useStore()
  const passed = usePassed()
  const { L } = useLight()
  useDay()
  const now = new Date()
  const plan = currentPlan(c, snap, now)
  const last = snap.settings.kanaPassed ? c.pack.lessons.at(-1)!.id : 'kana-10' // 学完了，或者等毕业测验：站在最后一课
  const at = plan.lessonId && plan.lessonId !== 'kana-test' ? plan.lessonId : last
  const here = STATIONS.indexOf(stationOf(at)!)
  const [view, setView] = useState(no && STATIONS[no - 1] ? no - 1 : here)
  const s = STATIONS[view]
  const [lit] = useState(takeLit)
  const [arrived] = useState(() => (latest().settings.arrived ?? -1) < here)
  useEffect(() => { if (arrived) save({ settings: { ...latest().settings, arrived: here } }) }, []) // eslint-disable-line

  // 先画眼前这一站，空下来再画左右两站，打开就不会慢
  const [near, setNear] = useState(false)
  useEffect(() => { const t = setTimeout(() => setNear(true), 700); return () => clearTimeout(t) }, [])

  const roll = useRef<HTMLDivElement>(null)
  const place = (i: number, smooth: boolean) => { const el = roll.current; el?.scrollTo?.({ left: i * (el.clientWidth + GAP), behavior: smooth ? 'smooth' : 'instant' }) }
  const look = (i: number) => { setView(i); place(i, true) }
  useLayoutEffect(() => {
    place(view, false)
    const keep = () => place(Math.round(viewRef.current), false)
    addEventListener('resize', keep)
    return () => removeEventListener('resize', keep)
  }, []) // eslint-disable-line
  const viewRef = useRef(view)
  viewRef.current = view
  function onScroll() {
    const el = roll.current!, w = el.clientWidth + GAP
    if (!el.clientWidth) return
    const p = el.scrollLeft / w
    // 远山走得慢一点
    el.querySelectorAll<SVGElement>('.far').forEach(f => { f.style.transform = `translate3d(${((p - +f.closest<HTMLElement>('.stop')!.dataset.i!) * 70).toFixed(1)}px, 0, 0)` })
    const i = Math.round(p)
    if (i !== viewRef.current) setView(i)
  }
  // 屏幕矮的时候达摩可能在下面，往上推一点让它露出来
  useEffect(() => {
    // 量灯脚，不量达摩：它正在跳进来，位置还不准
    const foot = document.querySelector('.stop [aria-current]')?.closest('.spot'), card = document.querySelector('.trip-card')
    const hidden = foot && card ? foot.getBoundingClientRect().bottom - card.getBoundingClientRect().top + 10 : 0
    if (hidden > 0) window.scrollBy(0, hidden)
  }, [])

  const days = streak(snap.log, now), stamps = N5_STATIONS.filter(x => stamped(x, passed)).length
  const pal = <Pal plan={plan} arrived={arrived} lit={lit} at={at} />
  return <div className={`trip-view ${L.phase}`} style={{ '--soil': L.tone(LAND[L.season].deep), '--air': L.haze } as CSSProperties}>
    <LampInk />
    <div className="frame"><div className="map">
      <Sky />
      <div className="roll" ref={roll} onScroll={onScroll}>{STATIONS.map((x, i) => <section key={x.id} className="stop" data-i={i} inert={i !== view}>
        {(i === view || (near && Math.abs(i - view) === 1)) && <>
          <Land id={x.id} />
          {i > here ? <div className="mist" /> : i === here && arrived && <div className="mist open" />}
          <Road c={c} s={x} at={i === here ? at : null} lit={lit} pal={i === here ? pal : null} />
        </>}
      </section>)}</div>
      <Weather />
      <div className="map-top">
        <a className="pill" href="#/practice" aria-label={`连续学了 ${days} 天，看打卡记录`}><Flame /><b className="num">{days}</b>天</a>
        <a className="pill" href="#/album" aria-label={`印章 ${stamps} 枚，共 10 枚，打开印章册`}><i className="hanko" lang="ja">印</i><b className="num">{stamps}</b>/ 10</a>
      </div>
      <p className="cartouche" aria-hidden="true" key={s.id} lang="ja"><b>{s.ja}</b><span>{s.kana ? 'たびのはじまり' : `その${KAN[N5_STATIONS.indexOf(s)]}`}</span></p>
      {view > 0 && <button className="turn back" aria-label={`看前一站：${STATIONS[view - 1].zh}`} onClick={() => look(view - 1)}><Icon name="next" /></button>}
      {view < STATIONS.length - 1 && <button className="turn" aria-label={`看下一站：${STATIONS[view + 1].zh}`} onClick={() => look(view + 1)}><Icon name="next" /></button>}
    </div></div>
    <div className="trip-foot">
      {update}
      {backupDue(snap.settings, now) && snap.cards.length > 0 && <Notice kind="warn"><div className="row"><p className="grow">已经超过 7 天没有备份学习记录。</p><a className="btn" href="#/me">去备份</a></div></Notice>}
      <section className="trip-card" key={view === here ? 'here' : s.id}>
        <div className="row"><h1>{stationTitle(s)}</h1><Lights s={s} passed={passed} here={view === here} /></div>
        {view === here ? <Today c={c} plan={plan} /> : <>
          <h2>{stamped(s, passed) ? '这一站的灯都亮了。' : `第 ${s.from}–${s.to} 课`}</h2>
          <p className="muted">{s.ids.some(id => nameOf(c, id)) ? view > here ? '达摩还没走到这里。' : '点亮着的灯，可以回看那一课。' : '这一站的课还没做好，会陆续加入。'}</p>
          <a className="btn main" href="#/today" onClick={e => { e.preventDefault(); history.replaceState(null, '', '#/today'); look(here) }}>回到达摩身边</a></>}
      </section>
      <InstallHint />
    </div>
  </div>
}
const Flame = () => <svg viewBox="0 0 22 24" width="18" height="20" aria-hidden="true"><path d="M11 1C13 7 20 9 20 16A9 7.5 0 0 1 2 16C2 12 5 11 6 7 8 8 9 10 9 11 11 9 12 5 11 1Z" fill="#FF8A3C" /><path d="M11 12C12 15 15 15 15 18.5A4 3.6 0 0 1 7 18.500C7 16 10 15 11 12Z" fill="#FFE07A" /></svg>

/** 这一站亮了几盏灯 */
export function Lights({ s, passed, here }: { s: Station; passed: Set<string>; /** 达摩在这一站：下一盏标出来 */ here?: boolean }) {
  const n = here ? walked(s, passed) : -1
  return <span className="lights" role="img" aria-label={`${s.ids.length} 盏灯，亮了 ${walked(s, passed)} 盏`}>{s.ids.map((id, i) => <i key={id} className={passed.has(id) ? 'on' : i === n ? 'next' : undefined} />)}</span>
}

/** 路边的灯：一课一盏 */
function Road({ c, s, at, lit, pal }: { c: Content; s: Station; at: string | null; lit: string | null; pal: ReactNode }) {
  const { snap } = useStore()
  const passed = usePassed()
  const { L } = useLight()
  const spots = spotsOf(s.ids.length)
  return <ol aria-label={`${s.zh}的路线`}>{s.ids.map((id, i) => {
    const p = spots[i], n = s.from + i, title = nameOf(c, id)
    const ok = passed.has(id), now = id === at, seen = snap.lessons.some(l => l.lessonId === id)
    const st: LampState = ok ? 'lit' : now ? 'now' : seen ? 'seen' : 'dim'
    const label = `第 ${n} 课${title ? `：${title}` : ''}，${ok ? '已通过' : now ? '正在学' : seen ? '学过' : title ? '未解锁' : '还没做好'}`
    const lamp = <><i className="glow" /><Lamp n={n} state={st} L={L} /></>
    return <li key={id} className={`spot ${st}${id === lit ? ' just' : ''}`} style={{ '--x': p.x, '--y': p.y, '--k': p.k, '--px': p.px, '--py': p.py, zIndex: Math.round(p.y) } as CSSProperties}>
      {ok || now || seen ? <a href={`#/${s.kana ? `kana/${n}` : `lesson/${id}`}`} aria-label={label} aria-current={now ? 'step' : undefined}>{lamp}</a> : <span role="img" aria-label={label}>{lamp}</span>}
      {now && pal}
    </li>
  })}</ol>
}

/** 站在路上的达摩。点一下它会说话。 */
function Pal({ plan, arrived, lit, at }: { plan: Plan; arrived: boolean; lit: string | null; at: string }) {
  const { snap } = useStore()
  const passed = usePassed(), all = n5Done(passed), s = stationOf(at)!
  const [now] = useState(() => new Date())
  const done = !plan.blocks && !plan.testPending && !plan.reviewIds.length && snap.log.length > 0
  const [lines] = useState(() => talk({ now, log: snap.log, arrived, lit: !!lit, done, both: all, reviews: plan.reviewIds.length, test: plan.testPending, left: s.ids.length - walked(s, passed) }))
  const [n, setN] = useState(0)
  const [say, setSay] = useState<Line | null>(lines[0])
  const [poke, setPoke] = useState(0)
  const loud = snap.settings.sound !== false
  // 说完过一会儿就收起来
  useEffect(() => { const t = setTimeout(() => setSay(null), n ? 7000 : 11000); return () => clearTimeout(t) }, [n])
  useEffect(() => { if (lit) { const t = setTimeout(() => sfx('lamp'), 700); return () => clearTimeout(t) } }, [lit])

  function tap() {
    const next = lines[n + 1] ?? chat(n + 1 - lines.length + now.getDate())
    setN(n + 1); setSay(next); setPoke(poke + 1)
    navigator.vibrate?.(12)
    if (loud) void playOnce(next.audio)
  }
  // 点亮上一盏灯以后，从那里跳到新的一盏旁边
  const from = lit ? spotsOf(s.ids.length)[s.ids.indexOf(lit)] : undefined
  const wear = done ? undefined : outfit(now)
  return <>
    <button className={`pal${from ? ' hop' : arrived ? ' drop' : ''}`} aria-label="达摩。点一下，它会说话" onClick={tap} style={from && { '--fx': from.px, '--fy': from.py } as CSSProperties}>
      <span className={poke ? `poke p${poke % 3}` : 'idle'} key={poke}>{done ? <Tub done={all} /> : <Daruma mood={wear === 'nightcap' && !poke ? 'sleepy' : poke ? 'smile' : 'happy'} wear={wear} done={all} />}</span>
    </button>
    <div className="say-box" role="status">{say && <div className="say" key={say.id + n}>
      <button aria-label={`听达摩说：${say.zh}`} onClick={() => void playOnce(say.audio)}><Icon name="sound" /></button>
      <div><Ja text={say.ja} furigana="always" /><p><Mixed text={say.zh} /></p></div></div>}</div>
  </>
}

/** 今天要做的事 */
function Today({ c, plan }: { c: Content; plan: Plan }) {
  const { snap } = useStore()
  const { minutes } = snap.settings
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
  return <>
    {plan.paused && <p className="small muted">待复习的比较多，今天先复习，不上新课。</p>}
    {first ? <>
      <h2>{first.title}</h2>
      {second ? <p className="muted">然后：{second.title}</p> : first.key === 'learn' ? <p className="muted">{lesson ? `新学 ${plan.blocks * 4} 个词` : fresh ? `从零开始，先学五十音。每天约 ${minutes} 分钟。` : '学完做个小测验'}</p>
        : first.key === 'test' ? <p className="muted">通过了，就能再点亮一盏灯。</p> : null}
      <div className="row">{play && <a className="btn" href="#/game">闯关</a>}<a className="btn main grow" href={`#/${first.to}`}>{first.go}</a></div>
    </> : <>
      <h2>今天的学习完成了。</h2>
      <Learned c={c} />
      <p className="muted">{plan.lessonId === null ? '现有的课都学完了。继续每天复习，后面的课做好后会出现在地图上。' : '睡一觉，明天再复习，会记得更牢。'}</p>
      {play && <a className="btn" href="#/game">再来一局闯关</a>}
    </>}
    {!snap.settings.kanaPassed && plan.lessonId !== 'kana-test' && <a className="btn plain small" href="#/kana-test">已经会五十音？直接考测验</a>}
  </>
}

/** 今天新学会的词，点一下可以听 */
function Learned({ c }: { c: Content }) {
  const { snap } = useStore()
  const d = new Date(), tomorrow = +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
  const ids = new Set(snap.cards.filter(x => x.reps === 0 && +x.due === tomorrow).map(x => x.id))
  const got = [...c.pack.words.filter(w => ids.has(w.id)).map(w => ({ id: w.id, ja: w.surface, zh: w.meaning, audio: w.audio })), ...c.kana.filter(k => ids.has(k.id)).map(k => ({ id: k.id, ja: k.char, zh: k.romaji, audio: k.audio }))]
  if (!got.length) return null
  return <div className="learned"><p className="small muted">今天新学了 {got.length} 个：</p>
    <div className="chips">{got.map(w => <button key={w.id} lang="ja" aria-label={`听「${w.ja}」，${w.zh}`} onClick={() => void playOnce(w.audio)}>{w.ja}</button>)}</div></div>
}
