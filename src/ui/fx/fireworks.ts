import { canDraw, fit, still } from './weather'

interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; r: number; trail: boolean; drag: number; g: number }
interface Rocket { x: number; y: number; vy: number; to: number; kind: number }
const HUES = ['#FFD766', '#FF8FA8', '#7FD6F2', '#9BE7B4', '#FF9A6B', '#D9B3FF', '#FFFFFF']

/** 花火大会：一发一发升上去，在天上开花。有菊花、柳树、圆环和双色几种。 */
export function fireworks(cv: HTMLCanvasElement): () => void {
  const g = canDraw() ? cv.getContext('2d') : null
  if (!g) return () => {}
  let [w, h] = fit(cv, g), id = 0, last = 0, next = 0, shot = 0
  const sparks: Spark[] = [], rockets: Rocket[] = []
  const pick = () => HUES[Math.floor(Math.random() * HUES.length)]

  function burst(x: number, y: number, kind: number) {
    const size = Math.min(w, 460) * (.26 + Math.random() * .12), a = pick(), b = pick()
    const add = (n: number, v: number, o: Partial<Spark>, spread = .12) => {
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 6.283 + Math.random() * .06, s = v * (1 - spread + Math.random() * spread * 2)
        sparks.push({ x, y, vx: Math.cos(t) * s, vy: Math.sin(t) * s, life: 0, max: 1.5 + Math.random() * .6, c: a, r: 2.300, trail: true, drag: 1.7, g: 34, ...o })
      }
    }
    const v = size * 1.75
    if (kind === 0) { add(52, v, {}); add(34, v * .66, { c: b }); add(16, v * .32, { c: '#FFFFFF', r: 1.7 }) }
    else if (kind === 1) add(60, v * .86, { c: '#FFCF70', max: 2.8, g: 62, drag: 1.5, r: 1.8 }, .3)
    else if (kind === 2) { add(34, v * .95, { trail: false, r: 2.5 }, .015); add(18, v * .45, { c: b, trail: false }, .015) }
    else { add(30, v, { c: b }); add(30, v * .8, {}); for (let i = 0; i < 16; i++) sparks.push({ x: x + (Math.random() - .5) * size * 1.6, y: y + (Math.random() - .5) * size * 1.6, vx: 0, vy: 8, life: -.5 - Math.random() * .7, max: .3, c: '#FFFFFF', r: 2.200, trail: false, drag: 0, g: 0 }) }
    // 开花的一瞬间照亮天空
    sparks.push({ x, y, vx: 0, vy: 0, life: 0, max: .5, c: a, r: size * 1.8, trail: false, drag: 0, g: 0 })
  }
  const paint = (dt: number) => {
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, w, h)
    g.globalCompositeOperation = 'lighter'
    g.lineCap = 'round'
    for (const r of rockets) {
      r.y += r.vy * dt; r.vy += 240 * dt
      g.strokeStyle = 'rgba(255,226,160,.8)'; g.lineWidth = 2
      g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x + Math.sin(r.y * .1) * 1.500, r.y + 20); g.stroke()
    }
    for (let i = rockets.length - 1; i >= 0; i--) if (rockets[i].y <= rockets[i].to || rockets[i].vy > -40) { const [r] = rockets.splice(i, 1); burst(r.x, r.y, r.kind) }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]
      s.life += dt
      if (s.life > s.max) { sparks.splice(i, 1); continue }
      if (s.life < 0) continue
      const k = Math.exp(-s.drag * dt)
      s.vx *= k; s.vy = s.vy * k + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt
      const a = 1 - s.life / s.max
      if (s.r > 20) { const f = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); f.addColorStop(0, s.c); f.addColorStop(1, 'transparent'); g.globalAlpha = a * a * .28; g.fillStyle = f; g.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); continue }
      g.globalAlpha = Math.min(1, a * 1.5) * (a < .4 && Math.random() < .3 ? .4 : 1)
      if (s.trail) { g.strokeStyle = s.c; g.lineWidth = s.r; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * .13, s.y - s.vy * .13); g.stroke() }
      else { g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, s.r * (.4 + .6 * a), 0, 7); g.fill() }
    }
    g.globalAlpha = 1
  }
  if (still()) { // 不要动画：画一张定格的
    burst(w * .5, h * .24, 0); burst(w * .22, h * .15, 2); burst(w * .8, h * .14, 1)
    for (let i = 0; i < 14; i++) paint(.04)
    return () => {}
  }
  const loop = (ms: number) => {
    const dt = Math.min(.04, (ms - last) / 1000 || 0)
    last = ms
    if (ms > next) {
      const lane = [.5, .24, .77, .4, .64, .16, .84][shot % 7], to = h * (.12 + Math.random() * .16)
      const from = h * .62
      rockets.push({ x: w * lane + (Math.random() - .5) * 24, y: from, vy: -Math.sqrt(2 * 240 * (from - to) + 3600), to, kind: shot % 4 })
      next = ms + (shot < 3 ? 170 : 430 + Math.random() * 380)
      shot++
    }
    paint(dt)
    id = requestAnimationFrame(loop)
  }
  id = requestAnimationFrame(loop)
  const size = () => { [w, h] = fit(cv, g) }
  addEventListener('resize', size)
  return () => { cancelAnimationFrame(id); removeEventListener('resize', size) }
}

/** 彩纸屑：过关时从两边喷上来，再慢慢飘下 */
export function confetti(cv: HTMLCanvasElement, delay = 0): () => void {
  const g = canDraw() ? cv.getContext('2d') : null
  if (!g || still()) return () => {}
  const [w, h] = fit(cv, g), colors = ['#F2B84B', '#D33A24', '#F9BFD0', '#7FC8F0', '#FFFFFF', '#6BC48C']
  const bits = Array.from({ length: 90 }, (_, i) => {
    const left = i % 2 === 0
    return { x: left ? -8 : w + 8, y: h * (.55 + Math.random() * .3), vx: (left ? 1 : -1) * w * (.35 + Math.random() * .75), vy: -h * (.9 + Math.random() * 1.1), a: Math.random() * 6, s: 3 + Math.random() * 5, v: 2 + Math.random() * 7, c: colors[i % 6] }
  })
  let id = 0, last = 0, t = -delay
  const loop = (ms: number) => {
    const dt = Math.min(.04, last ? (ms - last) / 1000 : 0)
    last = ms; t += dt
    g.clearRect(0, 0, w, h)
    if (t > 0) for (const b of bits) {
      const k = Math.exp(-1.9 * dt)
      b.vx *= k; b.vy = b.vy * k + h * .62 * dt; b.x += (b.vx + Math.sin(t * 2 + b.a) * 16) * dt; b.y += b.vy * dt
      g.save(); g.translate(b.x, b.y); g.rotate(b.a + t * b.v * .5); g.scale(1, Math.cos(b.a + t * b.v)); g.fillStyle = b.c; g.globalAlpha = Math.max(0, Math.min(1, 5.5 - t))
      g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); g.restore()
    }
    if (t < 5.5) id = requestAnimationFrame(loop)
  }
  id = requestAnimationFrame(loop)
  return () => cancelAnimationFrame(id)
}
