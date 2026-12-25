import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import data from '../../../content/strokes.json'

const STROKES = data.strokes as Record<string, string[]>
const BOX = 109 // 笔顺数据里一个字的边长
const KEEP = 5

/** 田字格：先看笔顺动画（点一下重播），也可以用手指描。描字只是练手感，不打分，也不保存。 */
export function StrokeOrder({ text, children, tools }: { text: string; children?: ReactNode; /** 放在「描一描」旁边的按钮 */ tools?: ReactNode }) {
  const chars = [...text]
  const n = chars.length
  const [run, setRun] = useState(0)
  const [tracing, setTracing] = useState(false)
  const [ink, setInk] = useState<string[]>([])
  const [kept, setKept] = useState<string[][]>([])
  const pen = useRef<number | null>(null)

  const viewBox = `0 0 ${BOX * n} ${BOX}`
  let order = 0
  const model = chars.map((c, i) => <g key={i} transform={`translate(${BOX * i} 0)`}>
    {(STROKES[c] ?? []).map((d, j) => <path key={j} d={d} pathLength={1} style={{ animationDelay: `${0.3 + 0.55 * order++}s` }} />)}
  </g>)
  const drawn = (paths: string[]) => paths.map((d, i) => <path key={i} className="ink" d={d} />)

  function point(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const k = (BOX * n) / (r.width || BOX * n)
    return `${((e.clientX - r.left) * k).toFixed(1)} ${((e.clientY - r.top) * k).toFixed(1)}`
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (pen.current !== null) return // 只认第一根手指
    pen.current = e.pointerId
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const p = point(e)
    setInk(s => [...s, `M${p}h.01`])
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (pen.current !== e.pointerId) return
    const p = point(e)
    setInk(s => [...s.slice(0, -1), `${s.at(-1)}L${p}`])
  }
  const up = (e: PointerEvent) => { if (pen.current === e.pointerId) pen.current = null }

  const size = { '--n': n } as React.CSSProperties
  return (
    <div className="trace" style={size}>
      {tracing
        ? <div className="grid-box tracing"><svg viewBox={viewBox} role="img" aria-label={`描「${text}」`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <g className="guide">{model}</g>{drawn(ink)}
        </svg></div>
        : <button type="button" className="grid-box" key={run} aria-label={`「${text}」的笔顺，点一下重播`} onClick={() => setRun(run + 1)}>
          <svg viewBox={viewBox} aria-hidden="true">{model}</svg>
        </button>}
      {tracing && <div className="squares" aria-hidden="true">
        {Array.from({ length: KEEP }, (_, i) => <span key={i}><svg viewBox={viewBox}>{drawn(kept[i] ?? [])}</svg></span>)}
      </div>}
      {!tracing && children}
      <div className="row trace-tools">
        {tracing ? <>
          <button type="button" className="btn" onClick={() => { setTracing(false); setInk([]) }}>看笔顺</button>
          <button type="button" className="btn" disabled={!ink.length} onClick={() => setInk([])}>擦掉</button>
          <button type="button" className="btn green" disabled={!ink.length} onClick={() => { setKept(k => [...k, ink].slice(-KEEP)); setInk([]) }}>写好了</button>
        </> : <>{tools}<button type="button" className="btn green" onClick={() => setTracing(true)}>描一描</button></>}
      </div>
    </div>
  )
}
