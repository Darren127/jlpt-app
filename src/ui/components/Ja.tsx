import { createContext, useContext, useState } from 'react'
import type { Gloss as GlossMap, JaText } from '../../content/types'
import { parseFurigana } from '../../core/furigana'

export type Furigana = 'always' | 'tap'
/** 由页面决定默认显示方式：设置为「自动」时，N5 前 25 课显示，之后点一下才显示 */
export const FuriganaContext = createContext<Furigana>('always')
export const furiganaFor = (setting: 'auto' | Furigana, lessonNo = 1): Furigana =>
  setting === 'auto' ? (lessonNo <= 25 ? 'always' : 'tap') : setting

/** 一段日语。inline 用在按钮里，不能再放按钮，所以没有「显示假名」。 */
export function Ja({ text, furigana, inline }: { text: JaText; furigana?: Furigana; inline?: boolean }) {
  const mode = useContext(FuriganaContext)
  const [open, setOpen] = useState(false)
  const segs = parseFurigana(text)
  const hidden = (furigana ?? mode) === 'tap' && !open
  const body = segs.map((s, i) =>
    s.ruby ? <ruby key={i}>{s.text}<rt className={hidden ? 'hide' : undefined}>{s.ruby}</rt></ruby>
      : s.mark ? <span key={i} className="mark">{s.text}</span> : <span key={i}>{s.text}</span>)
  if (inline) return <span lang="ja">{body}</span>
  return <>
    <p lang="ja" className="ja pre">{body}</p>
    {hidden && segs.some(s => s.ruby) && <button className="btn plain" onClick={() => setOpen(true)}>显示假名</button>}
  </>
}

export function Gloss({ items }: { items?: GlossMap }) {
  if (!items) return null
  return <p className="gloss">{Object.entries(items).map(([ja, zh]) => <span key={ja}><span lang="ja">{ja}</span>：{zh}</span>)}</p>
}

/** 中文说明里夹着的日语（含假名的连续片段）标成日语，免得显示成中文字形 */
export function Mixed({ text }: { text: string }) {
  return <>{text.split(/([一-龯々ぁ-ヿ〜]*[ぁ-ヺー][一-龯々ぁ-ヿ〜]*)/).map((s, i) => (i % 2 ? <span key={i} lang="ja">{s}</span> : s))}</>
}
