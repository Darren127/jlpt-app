import type { ReactNode } from 'react'
import { stamped, stationOf, walked, type Station } from '../../core/trip'
import { arrival, fireworks, petals, seal, stairs, step } from '../art/svg'
import { PICS } from '../art/pics'
import { Daruma } from './Daruma'
import { Stamp } from './Hana'

/** 把写死的插画放进画面。旁边一定有文字说同样的意思。 */
export const Art = ({ w, h, svg, className }: { w: number; h: number; svg: string; className?: string }) =>
  <svg className={className} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />

export const WordPic = ({ id, size = 92 }: { id: string; size?: number }) => PICS[id]
  ? <svg className="pic" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: PICS[id] }} /> : null

export const Seal = ({ s, got, now }: { s: Station; got: boolean; now?: boolean }) =>
  <Art className={got ? 'seal got' : 'seal'} w={120} h={120} svg={seal(s.id, s.ja, got ? '#D6382C' : now ? '#5F8577' : '#8AA59A')} />

/** 闯关：答对一题，达摩跳上一级，点亮一盏灯笼；答错就倒下，再站起来 */
export function Climb({ solved, total, down, done }: { solved: number; total: number; down: boolean; done: boolean }) {
  const { x, y } = step(solved)
  return <div className="climb">
    <Art w={390} h={190} svg={stairs(solved, total)} />
    <div className="climber" style={{ left: `${((x - 6) / 390) * 100}%`, top: `${((y - 47) / 190) * 100}%` }}><div className={down ? 'down' : undefined}><Daruma mood={down ? 'cheer' : 'happy'} done={done} /></div></div>
  </div>
}

/** 过关：达摩走到鸟居下 */
export const Arrival = ({ stamp, done }: { stamp?: string; done?: boolean }) => <div className="arrival">
  <Art w={390} h={330} svg={arrival()} />
  <div className="hero"><Daruma mood="party" done={done} /></div>
  {stamp && <div className="slam"><Stamp>{stamp}</Stamp></div>}
</div>

export const Fireworks = ({ done, children }: { done: boolean; children: ReactNode }) => <main className="fireworks">
  <Art w={390} h={640} svg={fireworks()} />
  <div className="hero"><Daruma mood="party" done={done} /></div>
  {children}
</main>

/** 离下一枚印章还有几课 */
export function StampProgress({ lessonId, passed }: { lessonId: string; passed: Set<string> }) {
  const s = stationOf(lessonId)
  if (!s) return null
  const n = walked(s, passed), got = stamped(s, passed)
  return <div className="stamp-progress">
    <Seal s={s} got={got} now />
    <div className="grow stack"><strong>{got ? `得到${s.zh}印章！` : `再过 ${s.ids.length - n} 课，得到${s.zh}印章`}</strong>
      <div className="pips" aria-hidden="true">{s.ids.map((id, i) => <i key={id} className={i < n ? 'on' : undefined} />)}</div></div>
  </div>
}
export const FLOWER = petals()
