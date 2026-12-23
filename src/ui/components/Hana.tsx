import type { ReactNode } from 'react'

const N = 8, R = 38
const at = (turn: number, r: number) => `${(50 + r * Math.cos(turn * 2 * Math.PI)).toFixed(1)} ${(50 + r * Math.sin(turn * 2 * Math.PI)).toFixed(1)}`
const PETALS = `M${at(0, R)}` + Array.from({ length: N }, (_, i) => ` Q${at((i + 0.5) / N, R + 18)} ${at((i + 1) / N, R)}`).join('')

/** 花丸：日本老师批改时画的红花，表示做得好 */
export const Hana = () => <svg className="hana" viewBox="0 0 100 100" aria-hidden="true"><path pathLength={1} d="M50 18A32 32 0 1 1 26 29" /><path pathLength={1} d={PETALS} /></svg>

/** 通过测验后的大红花，中间写这一课的字 */
export const Stamp = ({ children }: { children: ReactNode }) => <div className="stamp"><Hana /><span lang="ja">{children}</span></div>

/** 写在方格里的词。太长的词不分格，免得字太小。 */
export function Squares({ text }: { text: string }) {
  const chars = [...text]
  if (chars.length > 5) return <p lang="ja" className="word">{text}</p>
  return <p lang="ja" className="cells" style={{ '--n': chars.length } as React.CSSProperties}>{chars.map((c, i) => <span key={i}>{c}</span>)}</p>
}
