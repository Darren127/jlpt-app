import type { ReactNode } from 'react'
import { backupDue } from '../../data/backup'
import { BLOCKS, planToday } from '../../core/today'
import { Notice, Progress } from '../components/Bits'
import { Hana } from '../components/Hana'
import { Mixed } from '../components/Ja'
import { StreakStrip } from '../components/StreakStrip'
import { InstallHint } from '../InstallGuide'
import { useDay, type Content } from '../hooks'
import { KANA_LESSON_INFO, KANA_MARK } from '../kanaLessons'
import { useStore } from '../store'
import { canPlay, n5Done } from './Game'

/** N5 全部课程完成后的规模（设计文档第 4 节） */
const N5 = { vocab: 800, grammar: 80, reading: 25, listening: 25 }

export function currentPlan(c: Content, snap: ReturnType<typeof useStore>['snap'], now = new Date()) {
  return planToday({
    cards: snap.cards, lessonIds: c.pack.lessons.map(l => l.id), kanaPassed: snap.settings.kanaPassed,
    states: snap.lessons, log: snap.log, minutes: snap.settings.minutes, now,
  })
}

export function Today({ c, update }: { c: Content; update?: ReactNode }) {
  const { snap } = useStore()
  useDay()
  const now = new Date()
  const plan = currentPlan(c, snap, now)
  const { minutes, kanaPassed } = snap.settings
  const lesson = c.pack.lessons.find(l => l.id === plan.lessonId)
  const kanaNo = plan.lessonId?.match(/^kana-(\d+)$/)?.[1]
  const fresh = snap.log.length === 0 && snap.lessons.length === 0

  const steps: { key: string; label: ReactNode; to: string | null }[] = []
  if (plan.reviewIds.length) steps.push({ key: 'review', label: <>复习 <b className="num">{plan.reviewIds.length}</b> 个</>, to: 'review' })
  if (kanaNo && plan.blocks) steps.push({ key: 'learn', label: <>五十音第 {kanaNo} 课：{KANA_LESSON_INFO[+kanaNo - 1].title}</>, to: `kana/${kanaNo}` })
  if (lesson && plan.blocks) steps.push({ key: 'learn', label: <>第 {lesson.no} 课：{lesson.title}<br /><span className="small muted">新学 {plan.blocks * 4} 个词</span></>, to: `learn/${lesson.id}` })
  const afterLearning = plan.blocks > 0 && (kanaNo || (snap.lessons.find(s => s.lessonId === plan.lessonId)?.blocksDone ?? 0) + plan.blocks === 4)
  if (plan.testPending || afterLearning) {
    const to = plan.lessonId === 'kana-test' ? 'kana-test' : kanaNo ? `kana-quiz/${kanaNo}` : `test/${plan.lessonId}`
    steps.push({ key: 'test', label: plan.lessonId === 'kana-test' ? '五十音毕业测验' : kanaNo ? `五十音第 ${kanaNo} 课测验` : `第 ${lesson?.no} 课测验`, to: plan.testPending ? to : null })
  }
  const first = steps.find(s => s.to)
  const has = (id: string) => snap.lessons.some(s => s.lessonId === id && s.passed)
  const count = (p: string) => snap.cards.filter(x => x.id.startsWith(p)).length
  const passages = (kind: string) => c.pack.lessons.filter(l => l.passage.kind === kind && has(l.id)).length
  const skills = [
    ['文字词汇', count('n5-w'), N5.vocab, '词'], ['语法', count('n5-g'), N5.grammar, '个'],
    ['阅读', passages('reading'), N5.reading, '篇'], ['听力', passages('listening'), N5.listening, '段'],
  ] as const

  const [head, sub] = kanaNo ? [`五十音 第 ${kanaNo} 课`, KANA_LESSON_INFO[+kanaNo - 1].title]
    : lesson ? [`N5 第 ${lesson.no} 课`, lesson.title]
      : plan.lessonId === 'kana-test' ? ['五十音毕业测验', '平假名和片假名'] : ['N5', '每天复习']
  const cells = kanaPassed ? c.pack.lessons.map(l => ({ id: l.id, mark: `${l.no}` })) : KANA_MARK.map((mark, i) => ({ id: `kana-${i + 1}`, mark }))

  return <>
    <header className="cover label"><div>
      <p lang="ja" className="cheer">がんばって</p>
      <h1>{head}</h1>
      <p><Mixed text={sub} /></p>
    </div></header>
    {update}
    <InstallHint />
    {fresh && <Notice><p>从零开始，先学五十音。每天约 {minutes} 分钟，学过的会自动安排复习。</p></Notice>}
    {plan.paused && <Notice kind="warn"><p>待复习的比较多，今天先复习，不上新课。明天再继续。</p></Notice>}
    {first ? <section className="stack">
      <ol className="steps">{steps.map(s => <li key={s.key}><span>{s.label}</span></li>)}</ol>
      <a className="btn main wide" href={`#/${first.to}`}>{first.key === 'test' ? '开始测验' : '开始今天的学习'}</a>
    </section> : <Notice kind="good">
      <p><strong>今天的学习完成了。</strong></p>
      <p>{plan.lessonId === null ? '现有的课都学完了。继续每天复习，后面的课做好后会出现在这里。' : '明天继续。睡一觉再复习，记得更牢。'}</p>
    </Notice>}
    {!fresh && <StreakStrip now={now} done={n5Done(c, snap)}>
      {canPlay(c, snap) && <a className="btn green" href="#/game">{first ? '玩一局闯关' : '再来一局闯关'}</a>}
    </StreakStrip>}
    {backupDue(snap.settings, now) && snap.cards.length > 0 && <Notice kind="warn">
      <p>已经超过 7 天没有备份。学习记录只存在这台设备里，建议备份一份。</p><a className="btn" href="#/me">去备份</a>
    </Notice>}
    <section className="stack">
      <div className="row between"><h2>{kanaPassed ? 'N5 进度' : '五十音'}</h2><span className="small muted num">学完 {cells.filter(x => has(x.id)).length} 课，共 {cells.length} 课</span></div>
      <ol className="squares lessons" aria-label={kanaPassed ? 'N5 的进度' : '五十音的进度'}>
        {cells.map((x, i) => {
          const now = x.id === plan.lessonId
          return <li key={x.id} className={now ? 'now' : has(x.id) ? 'done' : undefined} aria-label={`第 ${i + 1} 课，${has(x.id) ? '已通过' : now ? '正在学' : '未解锁'}`}>
            {has(x.id) && <Hana />}<span lang="ja">{x.mark}</span>
          </li>
        })}
      </ol>
      {kanaPassed && <div className="skills">
        {skills.map(([name, n, max, unit]) => <div key={name} style={{ display: 'contents' }}>
          <span>{name}</span><Progress value={n} max={max} label={name} /><span className="small muted num">{n} / {max} {unit}</span>
        </div>)}
      </div>}
      {kanaPassed && <p className="small muted">每天 {minutes} 分钟，新学 {BLOCKS[minutes] * 4} 个词。可以在「我」里调整。</p>}
    </section>
  </>
}
