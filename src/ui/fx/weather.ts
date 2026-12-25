import type { Season } from '../art/light'

export const still = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
export const canDraw = () => typeof CanvasRenderingContext2D !== 'undefined'

/** 按屏幕的清晰度设好画布，返回宽高 */
export function fit(cv: HTMLCanvasElement, g: CanvasRenderingContext2D): [number, number] {
  const k = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight
  cv.width = Math.round(w * k); cv.height = Math.round(h * k)
  g.setTransform(k, 0, 0, k, 0, 0)
  return [w, h]
}
interface Bit { x: number; y: number; z: number; a: number; s: number; w: number }

/** 飘着的东西：冬天的雪、春天的花瓣、秋天的红叶、夏夜的萤火虫 */
export function weather(cv: HTMLCanvasElement, season: Season, night: boolean): () => void {
  const g = canDraw() ? cv.getContext('2d') : null
  if (!g || (season === 'summer' && !night)) return () => {}
  let [w, h] = fit(cv, g)
  const fly = season === 'summer', n = Math.round((w * h) / (fly ? 15000 : season === 'winter' ? 4200 : 13000))
  const make = (top = false): Bit => ({ x: Math.random() * w * 1.1, y: top ? -12 : fly ? h * (.45 + Math.random() * .5) : Math.random() * h, z: .35 + Math.random() * .65, a: Math.random() * 6.28, s: .6 + Math.random() * .8, w: Math.random() * 6.28 })
  const bits = Array.from({ length: n }, () => make())
  const petal = new Path2D('M0-6C4-6 6-2 4 3Q2 6 0 4.500Q-2 6-4 3C-6-2-4-6 0-6Z')
  const leaf = new Path2D('M0-9L2-5L6-7L5-3L9-2L5 0L6 4L2 2L.6 7L-.6 7L-2 2L-6 4L-5 0L-9-2L-5-3L-6-7L-2-5Z')
  const colors = season === 'spring' ? ['#FFD9E4', '#F9BFD0', '#FFEAF0'] : ['#E2602C', '#F2AE4A', '#B8351F']
  let last = 0, id = 0

  const draw = (dt: number, t: number) => {
    g.clearRect(0, 0, w, h)
    bits.forEach((b, i) => {
      if (fly) {
        b.a += (Math.random() - .5) * dt * 3
        b.x += Math.cos(b.a) * 12 * dt; b.y += Math.sin(b.a) * 9 * dt
        if (b.x < -10 || b.x > w + 10 || b.y < h * .35 || b.y > h) Object.assign(b, make())
        const k = Math.max(0, Math.sin(t * 1.4 * b.s + b.w)), r = 9 * b.z + 3, glow = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r)
        glow.addColorStop(0, `rgba(235,255,150,${.95 * k})`); glow.addColorStop(.25, `rgba(200,245,110,${.4 * k})`); glow.addColorStop(1, 'rgba(180,240,90,0)')
        g.fillStyle = glow; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill()
        return
      }
      const snow = season === 'winter'
      b.y += (snow ? 26 : 34) * b.z * dt; b.a += dt * b.s; b.x += (Math.sin(b.a + b.w) * (snow ? 12 : 26) - (snow ? 5 : 16)) * b.z * dt
      if (b.y > h + 12 || b.x < -20) Object.assign(b, make(true))
      if (snow) { g.fillStyle = `rgba(255,255,255,${.35 + .6 * b.z})`; g.beginPath(); g.arc(b.x, b.y, .8 + 2.3 * b.z * b.s, 0, 7); g.fill(); return }
      g.save(); g.translate(b.x, b.y); g.rotate(b.a * 1.4); g.scale(b.z * b.s, b.z * b.s * (.35 + .65 * Math.abs(Math.cos(b.a * 1.9))))
      g.fillStyle = colors[i % 3]; g.globalAlpha = .95; g.fill(season === 'spring' ? petal : leaf); g.restore()
    })
  }
  if (still()) { draw(0, 1); return () => {} }
  const step = (ms: number) => { const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; draw(dt, ms / 1000); id = requestAnimationFrame(step) }
  id = requestAnimationFrame(step)
  const size = () => { [w, h] = fit(cv, g) }
  addEventListener('resize', size)
  return () => { cancelAnimationFrame(id); removeEventListener('resize', size) }
}
