import { n5Done, STATIONS, stationOf } from '../../core/trip'
import { Notice, Progress } from '../components/Bits'
import { Icon } from '../components/Icon'
import { Top } from '../components/Scenery'
import { StreakStrip } from '../components/StreakStrip'
import { useDay, type Content } from '../hooks'
import { currentPlan, usePassed } from '../plan'
import { useStore } from '../store'
import { canPlay } from './Game'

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
    <Top title="复习" station={(stationOf(plan.lessonId ?? '') ?? STATIONS[2]).id} />
    <StreakStrip now={new Date()} done={n5Done(passed)} />
    <section className="stack">
      {plan.reviewIds.length ? <a className="btn main" href="#/review">复习 {plan.reviewIds.length} 个</a> : <Notice kind="good"><p>现在没有要复习的内容。</p></Notice>}
      {canPlay(c, snap) && <a className="btn" href="#/game">玩一局闯关</a>}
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
