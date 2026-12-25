import { memory, reiwa } from '../../core/letter'
import { N5_STATIONS, n5Done, stamped, STATIONS, stationOf, walked, type Station } from '../../core/trip'
import { LETTERS } from '../../core/voice'
import { AudioButton } from '../components/AudioButton'
import { Daruma } from '../components/Daruma'
import { Ja, Mixed } from '../components/Ja'
import { Seal } from '../components/Scenes'
import { Top } from '../components/Scenery'
import type { Content } from '../hooks'
import { currentPlan, usePassed } from '../plan'
import { useStore } from '../store'
import { WISH_MARK } from '../wishes'
import { Missing } from './Learn'
import { Lights } from './Trip'

/** 朱印帐的一页：毛笔写的地名，盖上红印，旁边是日子 */
function Page({ s, got, date }: { s: Station; got: boolean; date?: string }) {
  return <span className={got ? 'goshuin got' : 'goshuin'} aria-hidden="true">
    {got && <i lang="ja" className="side">旅の記念</i>}
    <b lang="ja" style={{ '--n': s.ja.length } as React.CSSProperties}>{s.ja}</b><Seal s={s} got={got} />
    {got && date && <i lang="ja" className="side date">{reiwa(date)}</i>}
  </span>
}

/** 印章册 */
export function Album({ c }: { c: Content }) {
  const passed = usePassed(), all = n5Done(passed)
  const { snap } = useStore()
  const plan = currentPlan(c, snap)
  const here = plan.lessonId ? stationOf(plan.lessonId) : undefined
  const { wish } = snap.settings
  const list = (rows: Station[], label: string) => <ol className="album" aria-label={label}>{rows.map(s => {
    const got = stamped(s, passed)
    return <li key={s.id}><a href={got ? `#/letter/${s.id}` : `#/today/${STATIONS.indexOf(s) + 1}`}><Page s={s} got={got} date={memory(s, c.pack, c.kana, snap.cards, snap.lessons).date} />
      <strong>{s.zh}</strong><span className="small muted">{got ? '盖好了' : s === here ? `正在走 ${walked(s, passed)} / ${s.ids.length}` : `第 ${s.from}–${s.to} 课`}</span></a></li>
  })}</ol>
  return <>
    <Top title="印章册" station={here?.id} />
    <section className="vow"><Daruma mood={all ? 'party' : 'happy'} done={all} size={104} belly={wish ? WISH_MARK[wish.kind] : '福'} />
      <div className="grow"><h2>{all ? '十枚印章集满了，愿望实现了！' : wish ? '你的愿望' : '集满十枚印章'}</h2>
        {wish && <p className="wish-text">{wish.text}</p>}
        {!all && <p className="small muted">从东京走到广岛，达摩就会得到另一只眼睛。</p>}</div></section>
    <section className="stack"><h2>N5</h2>{list(N5_STATIONS, 'N5 的印章')}<p className="small muted">现在有 {c.pack.lessons.length} 课，全部约 50 课，会陆续加入。走到广岛以后，还有两套模拟考。</p></section>
    <section className="stack"><h2>出发前：五十音</h2>{list(STATIONS.filter(s => s.kana), '五十音的印章')}</section>
    <section className="stack"><h2>以后的旅行</h2><ul className="list">{['N4', 'N3', 'N2', 'N1'].map(n => <li key={n} className="item muted"><span className="grow num">{n}</span><span className="small">准备中</span></li>)}</ul></section>
  </>
}

/** 走完一站，达摩写来的信 */
export function LetterPage({ c, id }: { c: Content; id: string }) {
  const { snap } = useStore()
  const passed = usePassed()
  const s = STATIONS.find(x => x.id === id), l = LETTERS[id]
  if (!s || !l || !stamped(s, passed)) return <Missing />
  const m = memory(s, c.pack, c.kana, snap.cards, snap.lessons)
  return <>
    <Top title={`${s.zh}的来信`} station={s.id} back={['album', '印章册']} />
    <div className="center"><Page s={s} got date={m.date} /></div>
    <article className="letter">
      <div className="row head"><div className="grow"><Ja text={l.ja} furigana="always" /><p className="small muted">{l.jaZh}</p></div><AudioButton src={l.audio} label="听达摩说" /></div>
      {l.zh.map(p => <p key={p}><Mixed text={p} /></p>)}
      <p>{m.kana ? `在这一站，你认识了 ${m.kana} 个假名。` : `在这一站，你学会了 ${m.words} 个词、${m.kanji} 个汉字和 ${m.grammar} 个语法。`}
        {m.hardest && <>最调皮的是「<span lang="ja">{m.hardest.ja}</span>」，你忘了它 {m.hardest.times} 次，还是把它记住了。</>}</p>
      <p className="sign"><Daruma mood="smile" size={64} done={n5Done(passed)} /><span>你的达摩</span></p>
    </article>
    <Lights s={s} passed={passed} />
    <a className="btn" href={`#/today/${STATIONS.indexOf(s) + 1}`}>回去看看{s.zh}的灯</a>
  </>
}
