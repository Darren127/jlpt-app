import { useState } from 'react'
import data from '../../../content/strokes.json'

const STROKES = data.strokes as Record<string, string[]>

/** 田字格里的笔顺动画，点一下重播 */
export function StrokeOrder({ text }: { text: string }) {
  const [run, setRun] = useState(0)
  const chars = [...text]
  let n = 0
  return (
    <div className={chars.length > 1 ? 'grid-boxes two' : 'grid-boxes'} key={run}>
      {chars.map((c, i) => (
        <button type="button" key={i} className="grid-box" aria-label={`${c} 的笔顺，点一下重播`} onClick={() => setRun(run + 1)}>
          <svg viewBox="0 0 109 109" aria-hidden="true">
            {(STROKES[c] ?? []).map((d, j) => <path key={j} d={d} pathLength={1} style={{ animationDelay: `${0.3 + 0.55 * n++}s` }} />)}
          </svg>
        </button>
      ))}
    </div>
  )
}
