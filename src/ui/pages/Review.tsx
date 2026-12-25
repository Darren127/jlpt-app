import { useState } from 'react'
import { review } from '../../core/srs'
import { AudioButton } from '../components/AudioButton'
import { ReportButton, Study } from '../components/Bits'
import { Squares } from '../components/Hana'
import { Ja, Mixed } from '../components/Ja'
import { addToday, go, type Content } from '../hooks'
import { useStore } from '../store'
import { currentPlan } from '../plan'
import { Daruma } from '../components/Daruma'
import { Peek, WordPic } from '../components/Scenes'
import { KanjiReadings, WordMeaning, WordMore } from './Learn'

function Front({ id, c }: { id: string; c: Content }) {
  if (id.startsWith('k-')) {
    const k = c.kana.find(x => x.id === id)!
    return <><p className="muted">怎么读？</p><Squares text={k.char} /></>
  }
  if (id.includes('-k')) return <><p className="muted">怎么读？什么意思？</p><Squares text={c.kanji(id).char} /></>
  if (id.includes('-g')) {
    const g = c.grammar(id)
    return <><p className="muted">用日语怎么说？</p><h2>{g.examples[0].zh}</h2></>
  }
  const w = c.word(id)
  return <><p className="muted">怎么读？什么意思？</p><Squares text={w.surface} /><AudioButton src={w.audio} label="听发音" big /></>
}

function Back({ id, c }: { id: string; c: Content }) {
  if (id.startsWith('k-')) {
    const k = c.kana.find(x => x.id === id)!
    return <div className="face"><div className="row"><p className="romaji">{k.romaji}</p><AudioButton src={k.audio} label="听发音" big auto /></div><p><span lang="ja">{k.example.ja}</span>　{k.example.zh}</p></div>
  }
  if (id.includes('-k')) return <KanjiReadings k={c.kanji(id)} c={c} />
  if (id.includes('-g')) {
    const g = c.grammar(id)
    return <div className="stack"><Ja text={g.examples[0].ja} /><div><AudioButton src={g.examples[0].audio} label="听例句" big auto /></div><p className="form"><strong lang="ja">{g.form}</strong></p><p className="pre"><Mixed text={g.explain} /></p></div>
  }
  const w = c.word(id)
  return <><div className="face"><WordMeaning w={w} /><WordPic id={id} size={112} /></div><WordMore w={w} /></>
}

export function Review({ c }: { c: Content }) {
  const { latest, save } = useStore()
  const [ids] = useState(() => currentPlan(c, latest()).reviewIds.filter(id => known(id, c)))
  const [queue, setQueue] = useState(ids)
  const [again, setAgain] = useState<string[]>([])
  const [second, setSecond] = useState(false)
  const [open, setOpen] = useState(false)
  const id = queue[0]

  function answer(ok: boolean) {
    const now = new Date()
    if (!second) {
      const s = latest()
      save({ cards: [review(s.cards.find(x => x.id === id)!, ok, now)], log: [addToday(s.log, { reviews: 1 }, now)] })
    }
    const rest = queue.slice(1)
    const miss = ok ? again : [...again, id]
    setOpen(false)
    if (rest.length === 0 && miss.length) { setQueue(miss); setAgain([]); setSecond(true) } else { setQueue(rest); setAgain(miss) }
  }

  if (!id) return (
    <Study title="复习" foot={<button className="btn main" onClick={() => go('today')}>回到地图</button>}>
      <div className="passed rest"><Daruma mood="smile" size={150} /><h2>复习完成</h2><p className="muted">{ids.length ? `今天复习了 ${ids.length} 个。睡一觉，会记得更牢。` : '现在没有要复习的内容。'}</p></div>
    </Study>
  )
  return (
    <Study title={second ? '再看一次刚才不记得的' : '复习'} at={second ? undefined : ids.length - queue.length} of={second ? undefined : ids.length}
      foot={open
        ? <><button className="btn even" onClick={() => answer(false)}>不记得</button><button className="btn main" onClick={() => answer(true)}>记得</button></>
        : <button className="btn main" onClick={() => setOpen(true)}>看答案</button>}>
      <div className="turn-in" key={`${id}-${second}`}><div className="face print"><Peek n={ids.indexOf(id)} /><Front id={id} c={c} /></div></div>
      {open && <div className="stack reveal"><Back id={id} c={c} /><ReportButton key={id} itemId={id} /></div>}
    </Study>
  )
}

/** 内容更新后，旧记录里可能有已经不存在的编号，跳过它们 */
function known(id: string, c: Content): boolean {
  return [c.kana, c.pack.words, c.pack.kanji, c.pack.grammar].some(rows => (rows as { id: string }[]).some(r => r.id === id))
}
