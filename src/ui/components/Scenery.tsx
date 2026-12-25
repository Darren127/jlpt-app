import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { lightAt, lightNow, under, type Light } from '../art/light'
import { landscape, sky, VIEW } from '../art/scenes'
import { canDraw, weather } from '../fx/weather'
import { Icon } from './Icon'

interface Now { L: Light; now: Date }
const make = (): Now => { const now = new Date(); return { L: lightNow(now), now } }
const LightContext = createContext<Now | null>(null)
/** 现在的光。整个 APP 用同一份，每 10 分钟变一次。 */
export const useLight = (): Now => { const [mine] = useState(make); return useContext(LightContext) ?? mine }

export function Daylight({ children }: { children: ReactNode }) {
  const slot = () => Math.floor(Date.now() / 600_000)
  const [s, set] = useState(slot)
  useEffect(() => {
    const check = () => set(slot())
    const timer = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check) }
  }, [])
  const value = useMemo(make, [s])
  // 页面顶端和手机状态栏也用现在的天色
  useEffect(() => {
    const [a, b] = value.L.sky, root = document.documentElement.style, top = under(a, 6)
    root.setProperty('--sky-1', top); root.setProperty('--sky-2', under(b))
    document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', top))
  }, [value])
  return <LightContext value={value}>{children}</LightContext>
}

/** 里面的画面都用指定时刻的光，例如过关总是在晚上 */
export function LightAt({ h, children }: { h: number; children: ReactNode }) {
  const { L: { season }, now } = useLight()
  const value = useMemo(() => ({ L: lightAt(h, season), now }), [h, season, now])
  return <LightContext value={value}>{children}</LightContext>
}

/** 天空。画布的位置和风景一样，所以天边总是对得上。 */
export const Sky = memo(function Sky() {
  const { L, now } = useLight()
  const svg = useMemo(() => sky(L, now), [L, now])
  return <svg className="sky" viewBox={VIEW} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
})

const TOP = 40 // 风景里最高的东西（塔尖）的位置，再上面是空的，不用画
/** 一站的风景。远山单独一层，左右滑动时走得慢一点，看起来有远近。 */
export const Land = memo(function Land({ id }: { id: string }) {
  const { L } = useLight()
  const s = useMemo(() => landscape(id, L), [id, L])
  const box = `-140 ${TOP} 670 ${600 - TOP}`
  return <div className="land" aria-hidden="true">
    <svg className="far" viewBox={box} dangerouslySetInnerHTML={{ __html: s.far }} />
    <svg viewBox={box} dangerouslySetInnerHTML={{ __html: s.mid + s.near }} />
  </div>
})

/** 雪、花瓣、红叶、萤火虫 */
export function Weather() {
  const cv = useRef<HTMLCanvasElement>(null)
  const { L } = useLight()
  const night = L.phase === 'night' || L.phase === 'dusk'
  useEffect(() => (cv.current && canDraw() ? weather(cv.current, L.season, night) : undefined), [L.season, night])
  return <canvas ref={cv} className="weather" aria-hidden="true" />
}

/** 每一页的顶端：现在的天空，和达摩所在那一站的远景 */
export function Top({ title, station = 'fuji', back }: { title: string; station?: string; /** 上一页的地址和名字 */ back?: [string, string] }) {
  const { L } = useLight()
  const s = useMemo(() => landscape(station, L, 'top'), [station, L])
  return <header className="top">
    <div className="view" aria-hidden="true"><Sky /><svg className="strip" viewBox="-140 60 670 270" preserveAspectRatio="xMidYMax slice" dangerouslySetInnerHTML={{ __html: s.far + s.mid }} /></div>
    {back && <a className="btn plain round" href={`#/${back[0]}`} aria-label={`回到${back[1]}`}><Icon name="back" /></a>}
    <h1>{title}</h1>
  </header>
}
