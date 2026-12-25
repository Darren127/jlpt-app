import { mix, rgb, type Light, type Season } from './light'

export type P = [number, number]
export const rand = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const f = (v: number) => +v.toFixed(1)

/** 经过每个点的平滑曲线 */
function curve(pts: P[], start = 'M'): string {
  let d = `${start}${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)]
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
  }
  return d
}

/** 四季的地面、树和路 */
export const LAND: Record<Season, { far: string; hill: string; near: string; deep: string; path: string; edge: string; leaf: [string, string, string]; bloom: [string, string, string] }> = {
  spring: { far: '#8DB9A0', hill: '#A3D492', near: '#74BD74', deep: '#3C8F5B', path: '#F6E6C6', edge: '#CDB183', leaf: ['#3E8E5E', '#5FB071', '#94D28C'], bloom: ['#E58FAE', '#F7B9CC', '#FFE3EA'] },
  summer: { far: '#6DAE93', hill: '#7CC77A', near: '#4FAA63', deep: '#24744A', path: '#F1E0B9', edge: '#C2A874', leaf: ['#22704A', '#3C9560', '#74C07A'], bloom: ['#22704A', '#3C9560', '#74C07A'] },
  autumn: { far: '#A79A84', hill: '#E0BC6C', near: '#C59A4C', deep: '#86683A', path: '#F3E1BE', edge: '#BE9F70', leaf: ['#5F7A45', '#8C9A4E', '#BFC069'], bloom: ['#B8351F', '#E2602C', '#F7A03F'] },
  winter: { far: '#A9C0D8', hill: '#DEE9F4', near: '#F1F6FB', deep: '#B4CBE2', path: '#D3DFEC', edge: '#9FB6CF', leaf: ['#33605A', '#4C7D72', '#87ABA2'], bloom: ['#A9BFD6', '#D5E3F0', '#FFFFFF'] },
}

/** 画一层风景。渐变的编号带上这一层的名字，不会和别的图混在一起。 */
export class Pen {
  private defs = ''
  private n = 0
  private out = ''
  readonly land
  readonly snow: boolean
  constructor(readonly id: string, readonly L: Light) { this.land = LAND[L.season]; this.snow = L.season === 'winter' }

  t = (c: string, depth = 0) => this.L.tone(c, depth)
  add(...s: string[]) { this.out += s.join(''); return this }
  svg() { return `<defs>${this.defs}</defs>${this.out}` }

  /** 直线渐变，默认从上到下 */
  lin(stops: [number, string, number?][], [x1, y1, x2, y2] = [0, 0, 0, 1]) {
    const id = `${this.id}-${this.n++}`
    this.defs += `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${this.stops(stops)}</linearGradient>`
    return `url(#${id})`
  }
  rad(stops: [number, string, number?][], cx = .5, cy = .5, r = .5) {
    const id = `${this.id}-${this.n++}`
    this.defs += `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${this.stops(stops)}</radialGradient>`
    return `url(#${id})`
  }
  clip(d: string) {
    const id = `${this.id}-${this.n++}`
    this.defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`
    return `url(#${id})`
  }
  private stops = (s: [number, string, number?][]) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${f(a * 100) / 100}"`}/>`).join('')

  /** 灯光：窗、灯笼周围的一圈光 */
  halo(x: number, y: number, r: number, a = .8, c = '#FFB74D') {
    const k = a * this.L.glow
    return k < .04 ? '' : `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${this.rad([[0, c, k], [.35, c, k * .42], [1, c, 0]])}"/>`
  }
  /** 会亮灯的窗：白天是玻璃的颜色，晚上是灯光 */
  lamp = (day = '#8FB3CC', c = '#FFD98C', depth = 0) => mix(this.t(day, depth), c, Math.min(1, this.L.glow * 1.1))

  /** 一座座山。山脚融进雾里，冬天山顶有雪。 */
  range(o: { seed: number; y: number; h: number; c: string; depth: number; foot?: number; step?: number; peaks?: number; snow?: number }) {
    const r = rand(o.seed), step = o.step ?? 34, foot = o.foot ?? o.y + 70, ph = [r() * 6, r() * 6, r() * 6], k = o.peaks ?? 1
    const pts: P[] = []
    for (let x = -300; x <= 690; x += step) {
      const u = x / 100
      const v = .5 + .28 * Math.sin(u * 1.15 * k + ph[0]) + .16 * Math.sin(u * 2.7 * k + ph[1]) + .1 * Math.sin(u * 5.3 * k + ph[2])
      pts.push([x, o.y - o.h * Math.max(.02, v) - (r() - .5) * o.h * .09])
    }
    const d = `${curve(pts)}L690 ${foot}L-300 ${foot}Z`
    const top = Math.min(...pts.map(p => p[1])), span = foot - top
    this.add(`<path d="${d}" fill="${this.lin([[0, this.t(o.c, o.depth)], [Math.min(.9, (o.y - top) / span), this.t(o.c, Math.min(1, o.depth + .32))], [1, this.L.haze]])}"/>`)
    const snow = o.snow ?? (this.snow ? .62 : 0)
    if (snow) {
      const low = pts.map(([x, y], i): P => [x + (i % 2 ? 6 : -4), y + Math.max(0, (o.y - y) * .42) + (r() - .5) * 9])
      this.add(`<path clip-path="${this.clip(d)}" d="${curve(pts)}L${low.at(-1)}${curve([...low].reverse(), 'L')}Z" fill="${this.t('#FFFFFF', o.depth * .7)}" opacity="${snow}"/>`)
    }
    return this
  }

  /** 富士山：越往下越缓；雪顺着山沟往下拖出长短不一的尾巴 */
  fuji(x: number, y: number, s: number, depth = .3) {
    const w = (v: number) => 16 + .4 * v + .0062 * v * v, at = (t: number, v: number): P => [w(v) * t, v], r = rand(17)
    const rim = 'L-11-2.500L-4 .500L3-2L10 1', vs = [0, 12, 28, 46, 66, 88, 112, 136, 156]
    const left = vs.map(v => at(-1, v)), right = vs.map(v => at(1, v))
    const d = `M-16 0${rim}L16 0${curve(right).slice(1).replace(/^[^C]*/, '')}L${f(-w(156))} 156${curve([...left].reverse()).slice(1).replace(/^[^C]*/, '')}Z`
    const low: P[] = []
    for (let i = 0; i <= 26; i++) { const t = -1 + i / 13, mid = 1 - Math.abs(t) * .5; low.push(at(t, i % 2 ? 40 + r() * 12 : 52 + mid * (14 + r() * 40))) }
    const zig = (pts: P[]) => pts.map((q, i) => { if (!i) return `L${f(q[0])} ${f(q[1])}`; const o = pts[i - 1], tip = i % 2 ? .25 : .75; return `Q${f(o[0] + (q[0] - o[0]) * tip)} ${f(o[1] + (q[1] - o[1]) * (i % 2 ? .2 : .85))} ${f(q[0])} ${f(q[1])}` }).join('')
    const shade = low.filter(q => q[0] > 6)
    this.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="${d}" fill="${this.lin([[0, this.t('#56779F', depth)], [.5, this.t('#6E93BF', depth + .12)], [1, this.L.haze]])}"/>`,
      `<path d="M6-1L16 0${curve(right).slice(1).replace(/^[^C]*/, '')}H74C52 110 22 70 14 40Z" fill="${this.lin([[0, this.t('#1F3E78', depth), .5], [1, this.t('#1F3E78', depth), 0]])}"/>`,
      `<path d="M-16 0${rim}L16 0L${f(w(20))} 20L${f(low.at(-1)![0])} ${f(low.at(-1)![1])}${zig([...low].reverse())}Z" fill="${this.lin([[0, this.t('#FFFFFF', depth * .25)], [1, this.t('#F0F7FF', depth * .5)]])}"/>`,
      `<path d="M4-1L10 1L16 0L${f(w(20))} 20L${f(low.at(-1)![0])} ${f(low.at(-1)![1])}${zig([...shade].reverse())}Q14 24 4-1Z" fill="${this.t('#7FA0D2', depth)}" opacity=".5"/></g>`)
    return this
  }

  /** 雾：山脚柔柔的一层 */
  haze(x: number, y: number, w: number, a = .7, c = this.L.haze, h = 26) {
    this.add(`<ellipse cx="${x + w / 2}" cy="${y + 8}" rx="${w / 2}" ry="${h}" fill="${this.rad([[0, c, a], [.55, c, a * .55], [1, c, 0]])}"/>`)
    return this
  }
  /** 霞：日本画里横着的云带，两头是圆的 */
  kasumi(x: number, y: number, w: number, a = .5, c = this.L.cloud[0]) {
    const bar = (dx: number, dy: number, bw: number, h: number, o: number) => `<rect x="${f(x + dx)}" y="${f(y + dy)}" width="${f(bw)}" height="${h}" rx="${h / 2}" opacity="${o}"/>`
    this.add(`<g fill="${this.lin([[0, c, 0], [.3, c, a], [.8, c, a], [1, c, a * .3]], [0, 0, 1, 0])}">${bar(0, 0, w, 9, 1)}${bar(w * .22, -7, w * .5, 9, .8)}${bar(w * .1, 7, w * .62, 8, .7)}</g>`)
    return this
  }

  water(y0: number, y1: number, o: { glint?: number; c?: string; seed?: number } = {}) {
    const r = rand(o.seed ?? 5), [, m, l, z] = this.L.sky
    // 黄昏和清晨，天边是黄的，和海的蓝混在一起会发绿；这时让海水映出晚霞的粉和紫
    const [red, , blue] = rgb(z), warm = Math.max(0, Math.min(1, (red - blue) / 120)), sea = (cool: string, glow: string) => mix(cool, glow, warm)
    this.add(`<rect x="-300" y="${y0}" width="1000" height="${y1 - y0}" fill="${this.lin([
      [0, sea(mix(z, this.t(o.c ?? '#4F9CC8'), .35), mix(mix(z, l, .55), '#7A5C92', .24))],
      [.4, sea(mix(l, this.t(o.c ?? '#3E8BBE'), .5), mix(l, '#6A4F8C', .46))],
      [1, sea(mix(m, this.t(o.c ?? '#2A6FA6'), .6), mix(m, '#2F3270', .5))]])}"/>`)
    for (let i = 0; i < 46; i++) {
      const v = r() ** 1.5, y = y0 + 3 + v * (y1 - y0 - 6), w = 10 + v * 46 * r()
      this.add(`<rect x="${f(-280 + r() * 940)}" y="${f(y)}" width="${f(w)}" height="${f(.8 + v * 1.4)}" rx="1" fill="${mix(z, '#FFFFFF', .5)}" opacity="${f(.12 + r() * .3)}"/>`)
    }
    // 太阳或月亮在水面上的光
    const gx = o.glint ?? 268
    for (let i = 0; i < 16; i++) {
      const v = i / 16, y = y0 + 2 + v * (y1 - y0) * .9, w = 8 + r() * 16 + v * 24
      this.add(`<rect x="${f(gx - w / 2 + (r() - .5) * 10)}" y="${f(y)}" width="${f(w)}" height="${f(1 + v * 1.5)}" rx="1" fill="#FFF3D0" opacity="${f(.7 - v * .5)}"/>`)
    }
    return this
  }

  /** 起伏的地面：坡顶亮，往下慢慢暗；上沿有一道光 */
  ground(pts: P[], c: string, deep: string, depth = 0, bottom = 640) {
    const d = curve(pts), top = Math.min(...pts.map(q => q[1])), at = (y: number) => Math.min(1, (y - top) / (bottom - top)), dark = this.L.phase === 'night' || this.L.phase === 'dusk'
    this.add(`<path d="${d}L${pts.at(-1)![0]} ${bottom}L${pts[0][0]} ${bottom}Z" fill="${this.lin([[0, this.t(c, depth)], [at(top + 60), this.t(mix(c, deep, .3), depth * .7)], [at(top + 150), this.t(mix(c, deep, dark ? .85 : .62), depth * .3)], [1, this.t(mix(deep, '#1A2350', dark ? .35 : 0))]])}"/>`,
      `<path d="${d}" fill="none" stroke="${this.lin([[0, dark ? '#C9D8FF' : '#FFFDF0', .1], [.45, dark ? '#C9D8FF' : '#FFFDF0', dark ? .55 : .8], [.8, dark ? '#C9D8FF' : '#FFFDF0', .2]], [0, 0, 1, 0])}" stroke-width="2.200"/>`)
    return this
  }
  /** 坡上的一道影子或雪脊，让大片地面不显得空 */
  fold(pts: P[], w: number, a = .5) {
    const c = this.t(this.snow ? '#9DB9D8' : this.land.deep)
    const low = pts.map(([x, y], i): P => [x, y + w * Math.sin((Math.PI * i) / (pts.length - 1))])
    this.add(`<path d="${curve(pts)}${curve([...low].reverse(), 'L')}Z" fill="${this.lin([[0, c, a], [1, c, 0]])}"/>`)
    return this
  }
  /** 树下的影子 */
  shade(x: number, y: number, rx: number, a = .3) { this.add(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${f(rx * .2)}" fill="${this.rad([[0, this.t(this.snow ? '#6E8DB8' : '#123A2A'), a], [1, this.t(this.snow ? '#6E8DB8' : '#123A2A'), 0]])}"/>`); return this }

  cedar(x: number, y: number, s: number, depth = 0) {
    const [a, b] = this.land.leaf
    const c = this.lin([[0, this.t(b, depth)], [1, this.t(a, depth)]]), w = this.t('#F7FBFF', depth)
    const tier = (top: number, half: number, low: number) => `M0 ${top}C${-half * .3} ${top + 12} ${-half * .8} ${low - 6} ${-half} ${low}Q0 ${low + 7} ${half} ${low}C${half * .8} ${low - 6} ${half * .3} ${top + 12} 0 ${top}Z`
    this.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100) / 100})"><path d="M-3-6H3V6H-3Z" fill="${this.t('#6B4A38', depth)}"/><path d="${tier(-46, 22, -4)}${tier(-62, 17, -24)}${tier(-78, 12, -44)}" fill="${c}"/>`,
      this.snow ? `<path d="M0-78C-4-70-9-52-12-45Q-6-49-2-46T12-45C9-52 4-70 0-78ZM-10-35Q-15-26-17-25Q-9-30-5-26T17-25Q13-30 10-35Q4-29-10-35ZM-15-15Q-20-6-22-5Q-12-11-6-6T22-5Q18-10 14-15Q2-8-15-15Z" fill="${w}"/>` : '', '</g>')
    return this
  }
  /** 一片杉树林的剪影 */
  grove(x0: number, x1: number, y: (x: number) => number, n: number, s: number, depth: number, seed = 1) {
    const r = rand(seed)
    const xs = Array.from({ length: n }, () => x0 + r() * (x1 - x0)).sort((a, b) => y(a) - y(b))
    for (const x of xs) this.cedar(x, y(x) + 3, s * (.7 + r() * .55), depth)
    return this
  }

  /** 圆圆的树冠：春天是樱花，秋天是红叶，冬天积雪 */
  tree(x: number, y: number, s: number, o: { depth?: number; seed?: number; colors?: [string, string, string]; bare?: boolean } = {}) {
    if (this.snow && !o.colors) return this.bare(x, y, s, o.seed ?? 1, o.depth)
    const r = rand(o.seed ?? Math.round(x * 7 + y)), dp = o.depth ?? 0, [a, b, c] = (o.colors ?? this.land.bloom).map(v => this.t(v, dp)), trunk = this.t('#5F4038', dp)
    const pads: [number, number, number][] = [[-23, -43, 14], [21, -45, 14], [-4, -61, 17], [11, -35, 10], [-11, -35, 10], [28, -58, 9], [-27, -58, 9]].map(([px, py, pr]) => [px + (r() - .5) * 7, py + (r() - .5) * 6, pr * (.9 + r() * .25)])
    const dots = (n: number, size: number, up: number, spread: number, fill: string, op = 1) => {
      let g = ''
      for (const [px, py, pr] of pads) for (let i = 0; i < n; i++) { const t = r() * 6.283, q = Math.sqrt(r()) * spread; g += `<circle cx="${f(px + Math.cos(t) * q * pr * 1.15)}" cy="${f(py - up * pr + Math.sin(t) * q * pr * .8)}" r="${f(size * (.6 + r() * .8))}"/>` }
      return `<g fill="${fill}" opacity="${op}">${g}</g>`
    }
    this.shade(x, y + 2, 32 * s, .35)
    this.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100) / 100})"><path d="M-5 3Q-2-12-3-26L-20-42M-3-26L-4-56M-2-22L18-42M-12-34L-24-56M9-32L26-54" fill="none" stroke="${trunk}" stroke-width="3" stroke-linecap="round"/><path d="M-5 3Q-1-12-3-28" fill="none" stroke="${trunk}" stroke-width="6" stroke-linecap="round"/>`,
      `<g fill="${a}">${pads.map(([px, py, pr]) => `<ellipse cx="${f(px)}" cy="${f(py + 2)}" rx="${f(pr * 1.02)}" ry="${f(pr * .76)}"/>`).join('')}</g>`, dots(7, 3.6, -.1, 1.05, a), dots(11, 3.300, .22, .92, b), dots(9, 2.300, .42, .8, c), dots(3, 1.200, 0, 1.5, c, .9), '</g>')
    return this
  }
  bare(x: number, y: number, s: number, seed = 1, depth = 0) {
    const r = rand(seed), wood = this.t('#5A4450', depth), white = this.t('#FFFFFF', depth), lines: string[][] = [[], [], [], [], [], []]
    let snow = '', tips = ''
    const grow = (px: number, py: number, ang: number, len: number, lv: number) => {
      const nx = px + Math.cos(ang) * len, ny = py + Math.sin(ang) * len, mx = (px + nx) / 2 + (r() - .5) * len * .2, my = (py + ny) / 2
      lines[lv].push(`M${f(px)} ${f(py)}Q${f(mx)} ${f(my)} ${f(nx)} ${f(ny)}`)
      if (lv > 0 && Math.abs(Math.cos(ang)) > .35) snow += `M${f(px)} ${f(py - 1.3)}Q${f(mx)} ${f(my - 1.8)} ${f(nx)} ${f(ny - 1.1)}`
      if (lv === 5) { if (r() > .45) tips += `<circle cx="${f(nx)}" cy="${f(ny)}" r="${f(1 + r() * 1.3)}"/>`; return }
      const n = lv === 0 ? 3 : r() > .3 ? 2 : 3
      for (let i = 0; i < n; i++) grow(nx, ny, ang + (i - (n - 1) / 2) * (.62 + r() * .35) + (r() - .5) * .3 - Math.cos(ang) * .1, len * (.68 + r() * .16), lv + 1)
    }
    grow(0, 2, -Math.PI / 2 + (r() - .5) * .2, 27, 0)
    this.shade(x, y + 2, 30 * s, .4)
    this.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${s})" fill="none" stroke-linecap="round"><g stroke="${wood}">${lines.map((l, i) => `<path d="${l.join('')}" stroke-width="${[5.5, 3.6, 2.400, 1.600, 1, .7][i]}"/>`).join('')}</g><path d="${snow}" stroke="${white}" stroke-width="1.300" opacity=".9"/><g fill="${white}" stroke="none">${tips}</g></g>`)
    return this
  }
  /** 松树：斜斜的树干，一层一层像云的枝叶 */
  pine(x: number, y: number, s: number, depth = 0, flip = 1) {
    const [a, b, c] = this.land.leaf, w = this.t('#F9FCFF', depth), bark = this.t('#5E4336', depth), r = rand(Math.round(x + y))
    const pad = (cx: number, cy: number, rx: number) => {
      const n = 5, ry = rx * .34
      let d = `M${f(cx - rx)} ${f(cy)}`
      for (let i = 0; i < n; i++) { const x0 = cx - rx + (2 * rx * i) / n, x1 = x0 + (2 * rx) / n, m = 1 - Math.abs((i + .5) / n - .5) * 1.3; d += `Q${f((x0 + x1) / 2)} ${f(cy - ry * (1 + m * 1.7 + r() * .3))} ${f(x1)} ${f(cy - (i === n - 1 ? 0 : ry * m * 1.1))}` }
      return `<path d="${d}Q${f(cx + rx * .4)} ${f(cy + ry * .75)} ${f(cx)} ${f(cy + ry * .35)}T${f(cx - rx)} ${f(cy)}Z" fill="${this.lin(this.snow ? [[0, w], [.5, w], [.62, this.t(b, depth)], [1, this.t(a, depth)]] : [[0, this.t(c, depth)], [.5, this.t(b, depth)], [1, this.t(a, depth)]])}"/>`
    }
    this.shade(x, y + 2, 34 * s, .35)
    this.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(flip * s * 100) / 100} ${s})"><path d="M-7 4C-3-14-16-28-9-46S12-66 6-92" fill="none" stroke="${bark}" stroke-width="7.500" stroke-linecap="round"/><path d="M-11-40Q-26-42-34-38M-2-56Q16-54 30-50M7-72Q-8-74-20-70" fill="none" stroke="${bark}" stroke-width="3.400" stroke-linecap="round"/>`,
      pad(-32, -36, 21), pad(29, -48, 22), pad(-19, -67, 21), pad(19, -80, 18), pad(3, -94, 18), '</g>')
    return this
  }
  /** 矮灌木 */
  bush(x: number, y: number, s: number, seed = 1) {
    const r = rand(seed * 31 + 7), [a, b, c] = (this.snow ? ['#8FA9C6', '#DCE8F3', '#FFFFFF'] : this.L.season === 'spring' ? ['#3E8E5E', '#5FB071', '#F7B9CC'] : this.L.season === 'autumn' ? ['#A5432A', '#D9702F', '#F2AE4A'] : ['#22704A', '#3C9560', '#7BC886']).map(v => this.t(v))
    const dots = (n: number, size: number, dy: number, fill: string) => { let g = ''; for (let i = 0; i < n; i++) { const t = r() * 3.1416, q = Math.sqrt(r()); g += `<circle cx="${f(Math.cos(t) * q * 19)}" cy="${f(-Math.sin(t) * q * 11 + dy)}" r="${f(size * (.7 + r() * .6))}"/>` } return `<g fill="${fill}">${g}</g>` }
    this.shade(x, y + 1, 24 * s, .3)
    this.add(`<g transform="translate(${x} ${y}) scale(${s})">${dots(12, 6, -4, a)}${dots(12, 4.600, -7, b)}${dots(10, this.snow ? 3.400 : 1.800, -9, c)}</g>`)
    return this
  }
  /** 夜里四周暗下来，中间的路亮一点 */
  dim() {
    const k = this.L.phase === 'night' ? .62 : this.L.phase === 'dusk' || this.L.phase === 'dawn' ? .3 : .1
    this.add(`<rect x="-300" y="280" width="1000" height="400" fill="${this.lin([[0, '#0B1540', 0], [.42, '#0B1540', k * .3], [.72, '#0A1238', k * .75], [1, '#080E2E', k]])}"/>`)
    return this
  }
  /** 一段路：近处宽，远处窄。冬天踩出来的雪路两边高，中间有脚印。 */
  road(pts: [number, number, number][], fade = 0, crest?: P[]) {
    const side = (k: number, dy = 0) => pts.map(([x, y, w], i): P => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(dx, ey) || 1
      return [x + (-ey / l) * w * k, y + (dx / l) * w * k * .5 + dy]
    })
    const shape = (dy: number, grow = 0) => `${curve(side(.5 + grow, dy))}${curve(side(-.5 - grow, dy).reverse(), 'L')}Z`
    const { path, edge } = this.land, far = this.t(path, .16 + fade), near = this.t(mix(path, edge, .18), fade * .5)
    this.add(crest ? `<g clip-path="${this.clip(`${curve(crest)}L700 700L-300 700Z`)}">` : '<g>', `<path d="${shape(3.5, .045)}" fill="${this.t(edge, fade)}" opacity=".75"/>`, `<path d="${shape(0)}" fill="${this.lin([[0, far], [1, near]])}"/>`)
    const r = rand(Math.round(pts[0][0] + pts[0][1]))
    let steps = ''
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) {
      const u = (k + .5) / 3, a = pts[i], b = pts[i + 1], w = a[2] + (b[2] - a[2]) * u, off = (k + i) % 2 ? .13 : -.13
      steps += `<ellipse cx="${f(a[0] + (b[0] - a[0]) * u + off * w + (r() - .5) * 2)}" cy="${f(a[1] + (b[1] - a[1]) * u + (r() - .5) * 2)}" rx="${f(w * .07)}" ry="${f(w * .036)}"/>`
    }
    this.add(`<g fill="${this.t(edge, fade)}" opacity="${this.snow ? .85 : .5}">${steps}</g></g>`)
    return this
  }
  /** 路边的草、小花；冬天是雪里露出的草尖 */
  tufts(spots: [number, number, number][], seed = 3) {
    const r = rand(seed), c = this.t(this.snow ? '#9DB4C9' : this.land.deep), flower = { spring: '#FFD3DF', summer: '#FFE27A', autumn: '#F7A03F', winter: '#FFFFFF' }[this.L.season]
    for (const [x, y, s] of spots) {
      const n = 4 + Math.floor(r() * 3)
      let d = ''
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 3.2; d += `M${f(x + a * .5 * s)} ${y}q${f(a * .2 * s)} ${f(-7 * s)} ${f(a * s)} ${f((-10 - r() * 7) * s)}` }
      this.add(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(1.9 * s)}" stroke-linecap="round"/>`)
      if (r() > .35) this.add(`<circle cx="${f(x + (r() - .5) * 14 * s)}" cy="${f(y - (9 + r() * 7) * s)}" r="${f(2.3 * s)}" fill="${this.t(flower)}"/>`)
    }
    return this
  }

  torii(x: number, y: number, s: number, depth = 0) {
    const red = this.lin([[0, this.t('#E4472F', depth)], [1, this.t('#A92418', depth)]]), dark = this.t('#1C2338', depth), hi = this.t('#FF8A66', depth), w = this.t('#FFFFFF', depth)
    this.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-41-56h82v8h-82z" fill="${red}"/><path d="M-32-86h10L-19 0h-15zM32-86H22L19 0h15z" fill="${red}"/><path d="M-30-80h3l1 74h-4zM24-80h3l-1 74h-4z" fill="${hi}" opacity=".55"/>`,
      `<path d="M-60-97Q0-84 60-97L55-81Q0-72-55-81Z" fill="${red}"/><path d="M-66-106Q0-91 66-106L61-96Q0-82-61-96Z" fill="${dark}"/>`, this.snow ? `<path d="M-66-106Q0-91 66-106L64-111Q0-97-64-111Z" fill="${w}"/>` : '',
      `<path d="M-6-79H6v22H-6z" fill="${dark}"/><path d="M-3.500-76H3.500v16H-3.500z" fill="${this.t('#E9B44C', depth)}"/><path d="M-36-5h19V3h-19zM17-5h19V3H17z" fill="${dark}"/></g>`)
    return this
  }
}
/** 亮不亮：决定画面上的字用白色还是墨色 */
export const isDark = (c: string) => { const [r, g, b] = rgb(c); return r * .299 + g * .587 + b * .114 < 150 }
