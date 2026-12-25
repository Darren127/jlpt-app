import type { ReactNode } from 'react'
import { streak, week, type Day } from '../../core/streak'
import { useStore } from '../store'
import { Daruma } from './Daruma'
import { Lamp, LampInk } from './Lamp'
import { LightAt, useLight } from './Scenery'

/** 一个星期七盏灯，总是画成晚上 */
function Week({ days }: { days: Day[] }) {
  const { L } = useLight()
  return <><LampInk /><ol className="week" aria-label="这个星期">
    {days.map(d => <li key={d.date} className={`${d.done ? 'done' : ''}${d.today ? ' today' : ''}`}
      aria-label={`星期${d.label}${d.today ? '，今天' : ''}，${d.done ? '学过了' : d.future ? '还没到' : d.today ? '还没学' : '没有学'}`}><i className="glow" /><Lamp n={d.label} state={d.done ? 'lit' : 'dim'} L={L} /></li>)}
  </ol></>
}

/** 达摩、连续天数和这个星期学过的日子 */
export function StreakStrip({ now, done, children }: { now: Date; done: boolean; children?: ReactNode }) {
  const { snap } = useStore()
  const n = streak(snap.log, now), days = week(snap.log, now)
  const studied = days.some(d => d.today && d.done)
  return (
    <section className="stack">
      <div className="row">
        <Daruma mood={studied ? 'smile' : 'calm'} done={done} size={76} />
        <div className="grow">
          <h2>{n ? <>连续学了 <span className="num">{n}</span> 天</> : '今天开始第 1 天'}</h2>
          <p className="small muted">{studied ? '今天已经打卡。' : n ? '今天学一点就能接上。' : '学一点就算打卡。'}7 天里漏一天也不会断。</p>
        </div>
      </div>
      <LightAt h={20.4}><Week days={days} /></LightAt>
      {children}
    </section>
  )
}
