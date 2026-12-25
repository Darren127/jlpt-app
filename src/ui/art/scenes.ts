import { mix, moonPhase, type Light } from './light'
import { Pen, rand, type P } from './pen'

/** 画面的范围：左右和上面都画到屏幕外，换大小时不会露边。手机上看到的是 x 0–390，地面到 y 600。 */
export const VIEW = '-140 -400 670 1000'
export interface Layers { far: string; mid: string; near: string }
const f = (v: number) => +v.toFixed(1)

// ———— 建筑 ————

/** 一片高楼。窗户合成两条路径，画得快。 */
function city(p: Pen, x0: number, x1: number, base: number, o: { seed: number; min: number; max: number; depth: number; c?: string; w?: number }) {
  const r = rand(o.seed)
  let on = '', off = '', x = x0
  while (x < x1) {
    const w = (o.w ?? 26) * (.65 + r() * .8), h = o.min + (o.max - o.min) * r() ** 1.6, top = base - h, c = mix(o.c ?? '#7F9BB8', r() > .5 ? '#A9BFD4' : '#5E7FA3', r() * .6)
    p.add(`<path d="M${f(x)} ${base + 40}V${f(top)}${r() > .72 ? `h${f(w * .3)}v-8h${f(w * .4)}v8` : ''}H${f(x + w)}V${base + 40}Z" fill="${p.lin([[0, p.t(c, o.depth)], [.7, p.t(c, o.depth + .25)], [1, p.L.haze]])}"/>`, `<path d="M${f(x + w * .72)} ${base + 40}V${f(top)}H${f(x + w)}V${base + 40}Z" fill="${p.t('#27406E', o.depth)}" opacity=".16"/>`)
    if (p.snow) p.add(`<path d="M${f(x - .5)} ${f(top + 1.500)}q${f(w / 2)}-5 ${f(w + 1)} 0z" fill="${p.t('#FFFFFF', o.depth * .5)}"/>`)
    for (let wy = top + 7; wy < base - 4; wy += 7) for (let wx = x + 4; wx < x + w - 4; wx += 5.5) { const d = `M${f(wx)} ${f(wy)}h2.600v3.400h-2.600z`; if (r() < .5) on += d; else if (r() < .5) off += d }
    x += w + (r() > .7 ? 5 : 1)
  }
  p.add(`<path d="${off}" fill="${p.t('#35507F', o.depth)}" opacity=".35"/>`, `<path d="${on}" fill="${p.lamp('#E3EEF5', '#FFDc91'.toUpperCase(), o.depth)}" opacity="${f(.45 + p.L.glow * .5)}"/>`)
}

function tokyoTower(p: Pen, x: number, y: number, s: number) {
  const leg = 'M-36 0C-23-52-12-104-5-172L-2-214H2L5-172C12-104 23-52 36 0H25C20-20 13-30 0-30S-20-20-25 0Z', body = p.clip(leg)
  const lit = (day: string, night: string) => mix(p.t(day), night, p.L.glow * .86)
  let lattice = ''
  for (let i = 0; i < 17; i++) { const yy = -i * 12.500, w = 40 - i * 2; lattice += `M${-w} ${yy}L${w} ${yy - 12.500}M${w} ${yy}L${-w} ${yy - 12.500}` }
  p.add(p.halo(x, y - 90 * s, 150 * s, .62, '#FF8A3D'))
  p.add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="${leg}" fill="${p.lin([[0, lit('#FFFFFF', '#FFE9C4')], [.14, lit('#E8542E', '#FFC26A')], [.42, lit('#E8542E', '#FF9B42')], [.46, lit('#FFFFFF', '#FFE2B0')], [.58, lit('#E8542E', '#FF8A34')], [1, lit('#D1401F', '#F0622A')]])}"/>`,
    `<g clip-path="${body}"><path d="${lattice}" stroke="${p.t('#7A2414')}" stroke-width="1.300" opacity=".5" fill="none"/><path d="M4-214L36 0H20L2-150Z" fill="${p.t('#7A2414')}" opacity=".22"/></g>`,
    `<path d="M-16-96H16L14-84H-14Z" fill="${lit('#F7F3EC', '#FFF3D6')}"/><path d="M-16-92H16" stroke="${lit('#8CA6BC', '#FFB648')}" stroke-width="2.500"/><path d="M-7-152H7L6-145H-6Z" fill="${lit('#F7F3EC', '#FFF3D6')}"/><path d="M0-212V-238" stroke="${lit('#C9D5DF', '#FFE9C4')}" stroke-width="1.800"/></g>`)
}

/** 塔：一层一层的飞檐 */
function pagoda(p: Pen, x: number, y: number, s: number, o: { wall?: string; roof?: string; tiers?: number; depth?: number } = {}) {
  const dp = o.depth ?? .06, wall = o.wall ?? '#C8452E', roof = o.roof ?? '#3C4C66', n = o.tiers ?? 5
  let g = '', yy = 0
  for (let i = 0; i < n; i++) {
    const w = 30 - i * 3.2, e = w + 17, h = 21 - i * .8
    g += `<path d="M${-w} ${yy}V${yy - h}H${w}V${yy}Z" fill="${p.lin([[0, p.t(mix(wall, '#1C2338', .35), dp)], [1, p.t(wall, dp)]])}"/>`
      + `<path d="M${-w + 4} ${yy - 3}V${yy - h + 8}H${-w * .34}V${yy - 3}ZM${w - 4} ${yy - 3}V${yy - h + 8}H${w * .34}V${yy - 3}Z" fill="${p.lamp('#F4E3C4', '#FFCF7A', dp)}"/><path d="M${-w * .2} ${yy}V${yy - h + 7}H${w * .2}V${yy}Z" fill="${p.t('#3A2620', dp)}"/>`
      + `<path d="M${-w - 5} ${yy - 1}H${w + 5}" stroke="${p.t('#F2DDBB', dp)}" stroke-width="2"/>`
    yy -= h
    g += `<path d="M${-e} ${yy + 6}Q${-e * .55} ${yy + 1} ${-w * .72} ${yy - 9}H${w * .72}Q${e * .55} ${yy + 1} ${e} ${yy + 6}Q${e * .5} ${yy + 9} 0 ${yy + 8}T${-e} ${yy + 6}Z" fill="${p.lin([[0, p.t(mix(roof, '#FFFFFF', .18), dp)], [1, p.t(roof, dp)]])}"/>`
      + (p.snow ? `<path d="M${-e + 5} ${yy + 3.5}Q${-e * .55} ${yy - 1} ${-w * .72} ${yy - 11}H${w * .72}Q${e * .55} ${yy - 1} ${e - 5} ${yy + 3.5}Q${e * .4} ${yy + 1} 0 ${yy + 2}T${-e + 5} ${yy + 3.5}Z" fill="${p.t('#FFFFFF', dp)}"/>` : '')
    yy -= 8
  }
  g += `<path d="M0 ${yy}V${yy - 34}" stroke="${p.t('#D9A441', dp)}" stroke-width="2.600"/><path d="M-5 ${yy - 6}h10M-4.500 ${yy - 11}h9M-4 ${yy - 16}h8M-3.500 ${yy - 21}h7" stroke="${p.t('#D9A441', dp)}" stroke-width="1.800"/>`
  p.add(p.halo(x, y - 46 * s, 92 * s, .4), `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`)
}

/** 城：石墙、白墙、绿瓦、金鯱 */
function castle(p: Pen, x: number, y: number, s: number) {
  const dp = .05, w = p.lin([[0, p.t('#FFFFFF', dp)], [1, p.t('#D7E2EA', dp)]]), roof = p.lin([[0, p.t('#8FC2B0', dp)], [1, p.t('#4C8A7A', dp)]]), gold = mix(p.t('#F0B93A'), '#FFDD7A', p.L.glow * .6), snow = p.t('#FFFFFF', dp)
  let g = `<path d="M-84 46C-72 24-66 6-64-14H64C66 6 72 24 84 46Z" fill="${p.lin([[0, p.t('#A9AFB8', dp)], [1, p.t('#6F7B8C', dp)]])}"/><path d="M-70 24h22v-12h26v14h28v-14h24v12h34M-64 2h30V-12M-22 0h36M34 2h28M-76 36h40v-10M-14 40h34v-12M44 40h30" fill="none" stroke="${p.t('#56616F', dp)}" stroke-width="1.500" opacity=".6"/>`
  const tiers: [number, number, number][] = [[-14, 58, 26], [-48, 47, 22], [-78, 37, 19], [-104, 27, 16], [-127, 18, 14]]
  tiers.forEach(([ty, hw, h], i) => {
    let win = ''
    for (let k = -hw + 9; k < hw - 6; k += 11) win += `M${k} ${ty - 5}v${-h + 13}h4.500v${h - 13}z`
    g += `<path d="M${-hw} ${ty}V${ty - h}H${hw}V${ty}Z" fill="${w}"/><path d="${win}" fill="${p.lamp('#4C5F78', '#FFD27F', dp)}"/>`
    const e = hw + 11, t = ty - h
    g += `<path d="M${-e} ${t + 5}Q${-hw * .8} ${t} ${-hw * .78} ${t - 8}H${hw * .78}Q${hw * .8} ${t} ${e} ${t + 5}Q0 ${t + 8} ${-e} ${t + 5}Z" fill="${roof}"/>`
      + (i === 1 || i === 3 ? `<path d="M-15 ${t + 3}Q-6 ${t - 2} 0 ${t - 15}Q6 ${t - 2} 15 ${t + 3}Z" fill="${roof}"/><path d="M-8 ${t + 2}L0 ${t - 8}L8 ${t + 2}Z" fill="${w}"/>` : '')
      + (p.snow ? `<path d="M${-e + 4} ${t + 2}Q${-hw * .8} ${t - 3} ${-hw * .78} ${t - 10}H${hw * .78}Q${hw * .8} ${t - 3} ${e - 4} ${t + 2}Q0 ${t - 2} ${-e + 4} ${t + 2}Z" fill="${snow}"/>` : '')
  })
  g += `<path d="M-15-149Q-18-160-10-164Q-9-156-6-149ZM15-149Q18-160 10-164Q9-156 6-149Z" fill="${gold}"/>`
  p.add(p.halo(x, y - 70 * s, 130 * s, .42, '#FFD08A'), `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`)
}

/** 合掌造り：陡陡的茅草屋顶 */
function gassho(p: Pen, x: number, y: number, s: number, dp = .04) {
  const thatch = p.lin([[0, p.t('#A88358', dp)], [1, p.t('#73563A', dp)]]), lamp = p.lamp('#F3E2C2', '#FFC868', dp), wood = p.t('#54382A', dp)
  p.add(p.halo(x, y - 14 * s, 62 * s, .75), `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 0V-24H34V0Z" fill="${p.t('#7A583F', dp)}"/><path d="M-28-3V-19H-10V-3ZM10-3V-19H28V-3Z" fill="${lamp}"/><path d="M-6 0V-20H6V0Z" fill="${wood}"/><path d="M-19-19V-3M19-19V-3M-28-11H-10M10-11H28" stroke="${wood}" stroke-width="1.400"/>`,
    `<path d="M-48-17L-5-80Q0-85 5-80L48-17Q42-14 38-19L0-71L-38-19Q-42-14-48-17Z" fill="${thatch}"/><path d="M-36-22L0-71L36-22Z" fill="${p.t('#8E6B49', dp)}"/><path d="M-9-34V-45H9V-34Z" fill="${lamp}"/><path d="M0-45V-34M-24-28H24M-14-50H14" stroke="${wood}" stroke-width="1.300"/>`,
    p.snow ? `<path d="M-47-20L-5-82Q0-87 5-82L47-20Q42-19 40-23L30-37Q24-33 22-41L8-60Q3-55 0-62Q-4-54-9-60L-22-41Q-25-33-31-38L-40-23Q-42-19-47-20Z" fill="${p.t('#FFFFFF', dp)}"/>` : '', '</g>')
}

/** 京都的町家：一排瓦顶和格子窗 */
function machiya(p: Pen, x: number, y: number, w: number, s: number, dp = 0, seed = 1) {
  const r = rand(seed), roof = p.lin([[0, p.t('#7C8BA3', dp)], [1, p.t('#46546C', dp)]]), wood = p.t('#6A4735', dp)
  let g = '', cx = 0
  while (cx < w) {
    const hw = 34 + r() * 18, h = 26 + r() * 9
    let lat = ''
    for (let k = 5; k < hw - 5; k += 3.4) lat += `M${f(cx + k)} -4V${f(-h + 9)}`
    g += `<path d="M${f(cx)} 0V${f(-h)}H${f(cx + hw)}V0Z" fill="${wood}"/><path d="M${f(cx + 4)} -4V${f(-h + 9)}H${f(cx + hw - 4)}V-4Z" fill="${p.lamp('#D9C7A6', '#FFC262', dp)}"/><path d="${lat}" stroke="${wood}" stroke-width="1.200"/>`
      + `<path d="M${f(cx - 6)} ${f(-h + 5)}L${f(cx + 5)} ${f(-h - 12)}H${f(cx + hw - 5)}L${f(cx + hw + 6)} ${f(-h + 5)}Z" fill="${roof}"/>` + (p.snow ? `<path d="M${f(cx - 4)} ${f(-h + 1)}L${f(cx + 5)} ${f(-h - 14)}H${f(cx + hw - 5)}L${f(cx + hw + 4)} ${f(-h + 1)}Q${f(cx + hw / 2)} ${f(-h - 3)} ${f(cx - 4)} ${f(-h + 1)}Z" fill="${p.t('#FFFFFF', dp)}"/>` : '')
      + (r() > .4 ? `<path d="M${f(cx + hw - 9)} ${f(-h + 7)}h7v10h-7z" rx="3" fill="${mix(p.t('#D8402B'), '#FF9A4A', p.L.glow * .8)}"/>` : '')
    cx += hw + 1
  }
  p.add(p.halo(x + (w * s) / 2, y - 14 * s, (w * s) / 1.7, .5), `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`)
}

function wheel(p: Pen, x: number, y: number, r: number) {
  const white = mix(p.t('#FFFFFF', .05), '#EAF6FF', p.L.glow), cs = ['#E9503A', '#F7C64A', '#4FB0D3', '#5DBB87', '#C77BD0', '#F28C48']
  let sp = '', cab = ''
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283, X = Math.cos(a), Y = Math.sin(a), c = mix(p.t(cs[i % 6]), cs[i % 6], p.L.glow)
    sp += `M0 0L${f(X * r)} ${f(Y * r)}`
    cab += p.halo(X * r, Y * r, 13, .5, cs[i % 6]) + `<circle cx="${f(X * r)}" cy="${f(Y * r)}" r="4.600" fill="${c}"/>`
  }
  p.add(p.halo(x, y, r * 1.9, .4, '#7FC8FF'), `<path d="M${x} ${y}L${x - 26} ${y + r + 26}M${x} ${y}L${x + 26} ${y + r + 26}" stroke="${p.t('#5E7893', .05)}" stroke-width="5" stroke-linecap="round"/>`,
    `<g transform="translate(${x} ${y})"><g class="spin"><path d="${sp}" stroke="${white}" stroke-width="1.300" opacity=".8"/><circle r="${r}" fill="none" stroke="${white}" stroke-width="3"/><circle r="${r * .82}" fill="none" stroke="${white}" stroke-width="1.200"/>${cab}</g><circle r="10" fill="${p.t('#27406E')}"/><path d="M0 0V-6M0 0H4" stroke="#FFE9A8" stroke-width="1.800" stroke-linecap="round"/></g>`)
}

/** 一节的地方小火车 */
function train(p: Pen, x: number, y: number, s: number, c = '#D8432E', cream = '#F8EBD0') {
  const w = p.lamp('#BFE0EC', '#FFE3A0')
  p.add(p.halo(x - 6 * s, y - 16 * s, 66 * s, .55, '#FFD58A'), `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-62 0V-26Q-62-37-52-37H50Q58-37 61-28L64 0Z" fill="${p.lin([[0, p.t(cream)], [.52, p.t(cream)], [.53, p.t(c)], [1, p.t(mix(c, '#5A1410', .35))]])}"/><path d="M-56-31h14v13h-14zM-38-31h14v13h-14zM-20-31h14v13H-20zM-2-31h14v13H-2zM16-31h14v13H16zM38-31h13q5 0 6 5l2 8H38z" fill="${w}"/><path d="M-60-40H50" stroke="${p.t('#6D7D8E')}" stroke-width="4" stroke-linecap="round"/>${p.snow ? `<path d="M-60-41Q0-47 52-41V-38H-60Z" fill="${p.t('#FFFFFF')}"/>` : ''}<path d="M-46 0h22M22 0h22" stroke="${p.t('#26324A')}" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="-9" r="2.600" fill="${mix(p.t('#FFF3C4'), '#FFF6D0', p.L.glow)}"/></g>`)
}

function deer(p: Pen, x: number, y: number, s: number, flip = 1, eat = false) {
  const c = p.lin([[0, p.t('#C58A54')], [1, p.t('#9A6238')]]), d = p.t('#7A4A2A'), w = p.t('#FFF6E6')
  const head = eat ? `<path d="M17-24Q30-18 33-3Q34 3 29 3Q25 2 24-5Q20-14 11-17Z" fill="${c}"/><path d="M22-13l9-5-4 8z" fill="${d}"/>` : `<path d="M14-22Q18-34 20-44Q22-51 29-50Q38-48 39-43Q38-39 31-39Q30-28 24-17Z" fill="${c}"/><path d="M22-48l-7-4 3 8z" fill="${d}"/><path d="M26-50Q24-62 30-68M25-58L19-63M30-50Q33-60 40-63" fill="none" stroke="${d}" stroke-width="2.200" stroke-linecap="round"/><circle cx="31" cy="-45" r="1.500" fill="${p.t('#1B1512')}"/>`
  p.add(`<g transform="translate(${x} ${y}) scale(${f(s * flip * 100) / 100} ${s})"><path d="M-18-14L-20 2M-12-14L-11 2M12-14L11 2M18-16L21 2" stroke="${d}" stroke-width="3.600" stroke-linecap="round"/><path d="M-22-18Q-24-31-8-31H12Q23-30 22-18Q18-10 0-11T-22-18Z" fill="${c}"/><path d="M-22-26q-6 2-4 9 4-2 6-7z" fill="${w}"/>${head}<g fill="${w}"><circle cx="-10" cy="-25" r="1.500"/><circle cx="-2" cy="-22" r="1.500"/><circle cx="6" cy="-26" r="1.500"/><circle cx="-6" cy="-18" r="1.300"/></g></g>`)
}

// ———— 每一站 ————
/** 每一课的灯 (x, y) 和站在路上的达摩 (px, py)，都是脚下的位置；k 是大小，越远越小。6 课的站用全部，5 课去掉第 4 个，4 课再去掉第 2 个。 */
interface Spot { x: number; y: number; k: number; px: number; py: number }
const SPOTS: Spot[] = [
  { x: 50, y: 536, k: 1, px: 122, py: 556 }, { x: 236, y: 514, k: .9, px: 164, py: 504 }, { x: 246, y: 438, k: .82, px: 306, py: 444 },
  { x: 186, y: 416, k: .76, px: 248, py: 404 }, { x: 112, y: 374, k: .72, px: 164, py: 370 }, { x: 186, y: 318, k: .66, px: 236, py: 324 },
]
export const spotsOf = (n: number) => SPOTS.filter((_, i) => n >= 6 || (i !== 3 && (n >= 5 || i !== 1)))
const GATE: P = [262, 292]

/**
 * 眼前的三层坡和那条路，每一站都一样，只换两旁的东西。
 * 路翻过一层坡就被前面的坡挡住一段，看起来才有远近。
 */
function land(p: Pen, o: { front?: () => void; back?: () => void } = {}) {
  const { hill, near, deep } = p.land
  const B: P[] = [[-300, 398], [-120, 372], [40, 384], [150, 396], [226, 384], [320, 366], [420, 370], [520, 358], [700, 352]]
  const A: P[] = [[-300, 452], [-100, 474], [30, 458], [150, 452], [256, 462], [340, 454], [430, 440], [560, 454], [700, 440]]
  p.ground([[-300, 318], [-150, 300], [10, 306], [120, 300], [262, 290], [390, 298], [520, 286], [700, 300]], hill, near, .2)
  o.back?.()
  p.torii(GATE[0], GATE[1], .46, .08)
  p.road([[236, 416, 42], [184, 386, 35], [150, 362, 29], [156, 340, 25], [196, 322, 21], [238, 307, 18], [262, 292, 14]], .08)
  p.ground(B, mix(hill, near, .55), near, .1).fold([[-60, 420], [40, 414], [130, 424], [200, 436]], 20, .35)
  p.bush(66, 402, .62, 2).bush(338, 384, .55, 5).bush(120, 408, .4, 8)
  p.road([[250, 492, 62], [284, 462, 54], [302, 436, 48], [294, 413, 43], [262, 396, 38], [214, 378, 34], [176, 364, 30]], .04, B)
  p.ground(A, near, mix(near, deep, .5), .03).fold([[230, 520], [300, 506], [380, 512], [470, 498]], 26, .4).fold([[-90, 520], [-10, 506], [40, 512], [74, 530]], 20, .35)
  p.road([[196, 660, 176], [138, 580, 118], [118, 532, 92], [150, 500, 76], [214, 478, 64], [270, 456, 54], [310, 432, 48]], 0, A)
  p.bush(56, 492, .9, 3).bush(312, 504, .8, 6)
  o.front?.()
  p.tufts([[28, 562, 1.2], [268, 540, 1], [340, 530, .9], [90, 432, .55], [212, 346, .45], [322, 578, 1.3]]).dim()
}

const SCENES: Record<string, (p: { far: Pen; mid: Pen; near: Pen }) => void> = {
  hiragana({ far, mid, near }) {
    far.range({ seed: 5, y: 226, h: 96, c: '#7E9FC4', depth: .5, foot: 290 }).haze(-120, 196, 340, .8).range({ seed: 8, y: 256, h: 96, c: '#6F9FA6', depth: .32, foot: 320 }).haze(150, 240, 380, .7)
    mid.ground([[-300, 292], [-100, 270], [60, 280], [220, 262], [400, 274], [700, 256]], mid.land.far, mid.land.hill, .26)
    mid.grove(-240, 60, x => 280 - (x + 240) * .03, 20, .5, .2, 4).grove(250, 640, x => 268 - (x - 250) * .02, 26, .52, .22, 6)
    land(near, { back: () => {
      gassho(near, 108, 318, .74, .1); gassho(near, 40, 340, 1.12); gassho(near, 336, 330, .8, .06)
      near.cedar(-8, 344, 1.1).cedar(-34, 352, 1.3).cedar(372, 334, .9).cedar(396, 342, 1.2).cedar(190, 306, .5, .1)
    }, front: () => { near.pine(352, 468, 1.05, 0, -1).tree(18, 478, .8, { seed: 4 }) } })
  },
  katakana({ far, mid, near }) {
    far.range({ seed: 21, y: 236, h: 66, c: '#7FA3C9', depth: .5, foot: 280 }).water(252, 330, { glint: 230 })
    far.haze(-80, 226, 300, .8)
    mid.ground([[-300, 276], [-140, 262], [40, 262], [98, 290], [130, 330]], mid.land.far, mid.land.near, .12)
    // 灯塔
    const m = mid
    m.add('<g transform="translate(58 0)">', m.halo(6, 176, 120, .75, '#FFE59A'), `<path d="M8 176L330 128V164Z" fill="${m.lin([[0, '#FFF0B8', .5 * m.L.glow], [1, '#FFF0B8', 0]], [0, 0, 1, 0])}"/>`,
      `<path d="M-8 272L-3 190H15L20 272Z" fill="${m.lin([[0, m.t('#FFFFFF')], [1, m.t('#CADAE6')]])}"/><path d="M-5.300 228H17.300L18.500 248H-6.500Z" fill="${m.t('#D8432E')}"/><path d="M-6 190H18V185H-6Z" fill="${m.t('#8A2B1E')}"/><path d="M-1 185V170H13V185Z" fill="${m.lamp('#CBE7F1', '#FFF0B0')}"/><path d="M-4 170Q6 156 16 170Z" fill="${m.t('#D8432E')}"/></g>`)
    land(near, { back: () => {
      const n = near, roof = [n.t('#D8573E'), n.t('#3E7FA8'), n.t('#E3A23E')]
      ;[[128, 332, .84], [168, 322, .64], [346, 322, .8]].forEach(([x, y, s], i) => n.add(n.halo(x, y - 12 * s, 46 * s, .7), `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0V-28H22V0Z" fill="${n.lin([[0, n.t('#FFFFFF')], [1, n.t('#E3E3DB')]])}"/><path d="M-28-26L0-52L28-26Z" fill="${roof[i]}"/>${n.snow ? `<path d="M-26-29L0-54L26-29Q12-33 0-40Q-12-32-26-29Z" fill="${n.t('#FFFFFF')}"/>` : ''}<path d="M-15-20h10v10h-10zM6-20h10v10H6z" fill="${n.lamp('#A8D3E6')}"/><path d="M12-42v-12h6v16z" fill="${n.t('#B7583F')}"/></g>`))
      n.add(`<path d="M-300 352Q-60 336 60 344T400 326T700 316" fill="none" stroke="${n.t('#8A7A6A')}" stroke-width="5" opacity=".7"/><path d="M-300 352Q-60 336 60 344T400 326T700 316" fill="none" stroke="${n.t('#E3E8EC')}" stroke-width="1.600" stroke-dasharray="3 5"/>`)
      train(n, 62, 340, .62)
    }, front: () => { near.tree(356, 470, .95, { seed: 9 }).tree(14, 482, .75, { seed: 14 }) } })
  },
  tokyo({ far, mid, near }) {
    far.fuji(24, 172, .62, .56).haze(-140, 246, 420, .9)
    city(far, -140, 530, 268, { seed: 12, min: 24, max: 118, depth: .52, w: 24 })
    far.haze(-200, 250, 600, .85)
    city(mid, -140, 530, 286, { seed: 41, min: 26, max: 104, depth: .24, w: 30 })
    tokyoTower(mid, 128, 304, .92)
    city(mid, -140, 530, 302, { seed: 5, min: 12, max: 44, depth: .1, w: 32, c: '#6E8BA9' })
    land(near, { back: () => near.grove(-260, 60, () => 316, 16, .5, .08, 3).grove(330, 640, () => 308, 16, .5, .08, 7), front: () => { near.tree(352, 474, 1.05, { seed: 5 }).tree(8, 476, .85, { seed: 11 }).tree(396, 420, .8, { seed: 2 }) } })
  },
  yokohama({ far, mid, near }) {
    far.fuji(20, 188, .5, .6).haze(-160, 240, 420, .9)
    city(far, -140, 530, 262, { seed: 33, min: 14, max: 60, depth: .5, w: 26 })
    far.water(262, 330, { glint: 236 })
    const m = mid, wall = (c: string) => m.lin([[0, m.t(c, .06)], [1, m.t(c, .26)]])
    const tower = (x: number, w: number, h: number, c: string, top = '') => {
      let on = ''; const r = rand(x + 999)
      for (let yy = 270 - h + 8; yy < 264; yy += 6.5) for (let xx = x + 4; xx < x + w - 4; xx += 5) if (r() < .62) on += `M${xx} ${f(yy)}h2.600v3h-2.600z`
      m.add(`<path d="M${x} 274V${270 - h}${top}H${x + w}V274Z" fill="${wall(c)}"/><path d="M${x + w * .7} 274V${270 - h}H${x + w}V274Z" fill="${m.t('#27406E')}" opacity=".14"/><path d="${on}" fill="${m.lamp('#7F9DB8', '#FFDD92')}" opacity=".9"/>`)
    }
    tower(120, 34, 168, '#C5D3DE', 'l5-9h24l5 9'); tower(160, 24, 104, '#D9E3EA'); tower(187, 22, 84, '#CBD9E3'); tower(212, 20, 66, '#D9E3EA')
    m.add(`<path d="M238 274V214Q264 196 278 186Q286 232 282 274Z" fill="${wall('#EAF1F5')}"/><path d="M244 262h32M244 250h34M246 238h34M250 226h31M256 214h25M264 202h16" stroke="${m.lamp('#9DB6C9', '#FFE09A')}" stroke-width="2.600" stroke-dasharray="3 2.600"/>`)
    wheel(m, 62, 196, 56)
    // 客船
    m.add(m.halo(330, 270, 60, .6), `<path d="M284 272H388L376 288H296Z" fill="${m.t('#FFFFFF')}"/><path d="M296 288H376L372 294H301Z" fill="${m.t('#27406E')}"/><path d="M304 272V262H366V272ZM314 262V253H352V262Z" fill="${m.t('#F1F5F8')}"/><path d="M326 253V240H336V253ZM341 253V243H349V253Z" fill="${m.t('#D8432E')}"/><path d="M292 278h84M308 267h54M318 257.500h30" stroke="${m.lamp('#7F9DB8', '#FFE09A')}" stroke-width="2.200" stroke-dasharray="3 3"/>`)
    land(near, { back: () => {
      const n = near, brick = n.lin([[0, n.t('#C4664A')], [1, n.t('#93432F')]])
      for (const [x, y, s] of [[-14, 330, 1], [352, 318, .8]]) {
        let w = ''
        for (let i = 0; i < 7; i++) w += `M${-44 + i * 13} -6v-10q4-6 8 0v10zM${-44 + i * 13} -22v-7q4-5 8 0v7z`
        n.add(n.halo(x, y - 14, 74 * s, .6), `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-52 0V-36H52V0Z" fill="${brick}"/><path d="M-56-35L-48-47H48L56-35Z" fill="${n.t('#4E5C70')}"/>${n.snow ? `<path d="M-54-38L-47-49H47L54-38Q0-43-54-38Z" fill="${n.t('#FFFFFF')}"/>` : ''}<path d="${w}" fill="${n.lamp('#E3D3BE', '#FFD07A')}"/></g>`)
      }
    }, front: () => { near.tree(354, 472, 1, { seed: 6 }).tree(14, 480, .82, { seed: 3 }) } })
  },
  kamakura({ far, mid, near }) {
    far.range({ seed: 14, y: 238, h: 74, c: '#7FA4C4', depth: .52, foot: 280 }).haze(-120, 224, 360, .85).water(254, 330, { glint: 300 })
    // 江之岛
    far.add(`<path d="M186 262Q200 236 232 230T292 240Q318 248 326 262Z" fill="${far.lin([[0, far.t('#5F9A7E', .22)], [1, far.t('#5F9A7E', .5)]])}"/><path d="M256 231V210h4v21" fill="${far.t('#E8EDF0', .2)}"/>`)
    mid.ground([[-300, 262], [-120, 240], [20, 236], [120, 256], [190, 300], [210, 330]], mid.land.far, mid.land.near, .16)
    mid.grove(-250, 150, x => 252 + Math.max(0, x - 40) * .22, 30, .62, .14, 12)
    const m = mid, bz = m.lin([[0, m.t('#8FB8A6', .04)], [.6, m.t('#5F8F82', .06)], [1, m.t('#476F68', .1)]]), sh = m.t('#2F5550'), hi = m.t('#C3DDCF')
    m.add(m.halo(92, 250, 120, .45, '#FFD9A0'), `<g transform="translate(92 316)"><path d="M-74 0V-15H74V0Z" fill="${m.lin([[0, m.t('#C9CFD6')], [1, m.t('#8E99A8')]])}"/><path d="M-66-15V-25H66V-15Z" fill="${m.t('#B2BBC6')}"/>`,
      `<path d="M-62-25Q-66-44-42-50Q-46-84-22-94Q-14-98-13-102H13Q14-98 22-94Q46-84 42-50Q66-44 62-25Q30-20 0-24T-62-25Z" fill="${bz}"/>`,
      `<path d="M-20-90Q-6-70 0-52Q8-72 22-92M-38-52Q-22-38 0-38T38-52M-52-34Q-26-46 0-30T52-34" fill="none" stroke="${sh}" stroke-width="2" opacity=".55" stroke-linecap="round"/>`,
      `<path d="M-13-40Q0-48 13-40Q8-32 0-32T-13-40Z" fill="${hi}" opacity=".5"/>`,
      `<path d="M-19-118Q-20-141 0-143T19-118Q18-101 0-99T-19-118Z" fill="${bz}"/><path d="M-20-120Q-23-142-8-147Q-6-156 0-156T8-147Q23-142 20-120Q16-134 0-134T-20-120Z" fill="${m.t('#43655F')}"/><path d="M-21-122q-4 10 0 19q3 1 4-3zM21-122q4 10 0 19q-3 1-4-3z" fill="${m.t('#6E9C8D')}"/><path d="M-12-119q5 3 9 0M3-119q5 3 9 0M-4-108q4 2.500 8 0" fill="none" stroke="${sh}" stroke-width="1.700" stroke-linecap="round"/><circle cy="-128" r="1.700" fill="${m.t('#F0E2B4')}"/>`,
      m.snow ? `<path d="M-13-148Q-6-158 0-158T13-148Q0-153-13-148ZM-42-62Q-44-84-22-94Q-26-80-36-74T-42-62ZM42-62Q44-84 22-94Q26-80 36-74T42-62Z" fill="${m.t('#FFFFFF')}"/>` : '', '</g>')
    land(near, { back: () => { train(near, 336, 318, .56, '#3F8062', '#F5E9C8'); near.cedar(-20, 344, 1.1).cedar(8, 350, .9) }, front: () => { near.pine(356, 472, 1.02, 0, -1).tree(12, 480, .85, { seed: 8 }) } })
  },
  hakone({ far, mid, near }) {
    far.fuji(112, 92, 1.12, .38).haze(-150, 214, 420, .85).range({ seed: 27, y: 250, h: 70, c: '#6E98A8', depth: .36, foot: 292, peaks: .8 })
    far.haze(120, 236, 380, .7).water(268, 330, { glint: 112 })
    const m = mid
    m.torii(116, 300, .82).add(`<path d="M84 302h64" stroke="${m.t('#FFE9D0')}" stroke-width="2" opacity=".5"/>`)
    for (let i = 0; i < 6; i++) m.add(`<rect x="${116 - 24 + i * 3}" y="${304 + i * 4}" width="${48 - i * 6}" height="1.800" rx="1" fill="${m.t('#D8432E')}" opacity="${f(.5 - i * .07)}"/>`)
    // 海盗船
    m.add(m.halo(214, 276, 44, .7), `<path d="M186 276H240L234 288H194Z" fill="${m.t('#A83A2A')}"/><path d="M186 276H240" stroke="${m.t('#F0C35A')}" stroke-width="2.500"/><path d="M200 276V246M214 276V240M228 276V248" stroke="${m.t('#5E4336')}" stroke-width="2"/><path d="M192 270V252Q200 258 208 252V270ZM206 268V246Q214 252 222 246V268ZM220 270V254Q228 259 235 254V270Z" fill="${m.t('#FFF8EA')}"/><path d="M196 282h34" stroke="${m.lamp('#F0C35A', '#FFE09A')}" stroke-width="2.200" stroke-dasharray="3 3"/>`)
    mid.ground([[-300, 262], [-160, 250], [-50, 274], [18, 312], [30, 340]], mid.land.far, mid.land.near, .14).grove(-250, 0, x => 256 + Math.max(0, x + 120) * .3, 16, .8, .1, 2)
    mid.ground([[330, 330], [352, 298], [430, 268], [540, 252], [700, 256]], mid.land.far, mid.land.near, .14).grove(366, 640, x => 292 - Math.min(110, x - 366) * .32, 16, .8, .1, 5)
    land(near, { back: () => {
      const n = near
      n.add(n.halo(344, 312, 66, .8), `<g transform="translate(344 326) scale(.86)"><path d="M-40 0V-26H40V0Z" fill="${n.t('#7A5440')}"/><path d="M-34-4V-20H-6V-4ZM4-4V-20H34V-4Z" fill="${n.lamp('#F1DFBC', '#FFC868')}"/><path d="M-27-20V-4M-20-20V-4M-13-20V-4M12-20V-4M19-20V-4M27-20V-4" stroke="${n.t('#54382A')}" stroke-width="1.200"/><path d="M-50-22L-34-44H34L50-22Z" fill="${n.lin([[0, n.t('#6D7F98')], [1, n.t('#3E4C64')]])}"/>${n.snow ? `<path d="M-46-28L-33-46H33L46-28Q0-34-46-28Z" fill="${n.t('#FFFFFF')}"/>` : ''}</g>`)
      n.add(`<g fill="none" stroke="${n.t('#FFFFFF', .2)}" stroke-width="5" stroke-linecap="round" opacity=".55"><path d="M318 292q-8-12 0-22t0-22"/><path d="M332 284q-8-12 0-22t0-20"/></g>`)
    }, front: () => { near.cedar(362, 478, 1.5).cedar(392, 470, 1.2).cedar(8, 486, 1.3).cedar(-22, 474, 1.5) } })
  },
  fuji({ far, mid, near }) {
    far.haze(-200, 120, 300, .5).fuji(176, 66, 1.62, .2).haze(-180, 236, 420, .9).haze(170, 252, 420, .85)
    far.range({ seed: 31, y: 282, h: 40, c: '#6FA0A0', depth: .34, foot: 310, peaks: 1.4, snow: 0 }).water(284, 340, { glint: 176 })
    mid.ground([[-300, 262], [-150, 246], [-20, 262], [60, 296], [96, 336]], mid.land.far, mid.land.near, .1).grove(-240, 20, x => 262 + Math.max(0, x + 40) * .36, 18, .74, .08, 8)
    pagoda(mid, 34, 304, .94, { wall: '#CF4630' })
    mid.tree(80, 318, .74, { seed: 3, depth: .04 }).tree(-14, 312, .8, { seed: 9, depth: .04 }).tree(104, 334, .6, { seed: 13, depth: .04 })
    land(near, { front: () => { near.tree(356, 470, 1.12, { seed: 7 }).tree(8, 480, .86, { seed: 4 }).tree(402, 432, .9, { seed: 12 }) } })
  },
  nagoya({ far, mid, near }) {
    far.range({ seed: 45, y: 236, h: 74, c: '#7FA0C0', depth: .54, foot: 290 }).haze(-140, 218, 420, .85)
    city(far, -140, 530, 278, { seed: 61, min: 14, max: 70, depth: .46, w: 26 })
    far.haze(-120, 258, 640, .8)
    mid.grove(-260, 40, () => 300, 18, .58, .12, 4).grove(220, 640, () => 296, 24, .58, .12, 9)
    castle(mid, 126, 296, .98)
    mid.water(334, 372, { glint: 126, seed: 11 })
    land(near, { back: () => near.pine(20, 352, .62, .04).pine(330, 330, .56, .04, -1).pine(366, 336, .66, .02), front: () => { near.pine(354, 472, 1.06, 0, -1).tree(10, 480, .85, { seed: 6 }) } })
  },
  kyoto({ far, mid, near }) {
    far.range({ seed: 52, y: 216, h: 98, c: '#7796B4', depth: .5, foot: 290, peaks: .7 }).haze(-140, 206, 420, .8).range({ seed: 57, y: 258, h: 80, c: '#6A9890', depth: .32, foot: 310, peaks: .8, snow: .3 }).haze(140, 244, 420, .75)
    machiya(mid, -200, 292, 260, .8, .24, 3); machiya(mid, 176, 286, 420, .74, .26, 8)
    pagoda(mid, 106, 306, 1.18, { wall: '#7A4A34', roof: '#3A4860', depth: .05 })
    machiya(mid, -170, 316, 190, 1, .1, 5)
    land(near, { back: () => { machiya(near, 304, 324, 190, .82, .04, 11); machiya(near, -120, 348, 150, 1.16, .02, 17); near.tree(170, 312, .46, { seed: 3, depth: .1 }).tree(286, 306, .42, { seed: 6, depth: .1 }) }, front: () => { near.tree(354, 472, 1.12, { seed: 15 }).tree(8, 482, .9, { seed: 16 }) } })
  },
  nara({ far, mid, near }) {
    far.range({ seed: 62, y: 226, h: 88, c: '#7DA2B8', depth: .5, foot: 290, peaks: .7 }).haze(-160, 214, 440, .85)
    far.ground([[-300, 256], [-60, 214], [90, 196], [230, 222], [420, 252], [700, 246]], far.land.hill, far.land.far, .42)
    mid.grove(-260, 20, () => 290, 20, .66, .16, 21).grove(232, 640, () => 284, 26, .66, .16, 22)
    const m = mid, roof = m.lin([[0, m.t('#7E8CA0')], [1, m.t('#414E66')]]), wall = m.t('#F4EEE2'), wood = m.t('#6C3F2C')
    let bay = ''
    for (let i = 0; i < 9; i++) bay += `M${-62 + i * 14.500} 0V-26`
    m.add(m.halo(124, 276, 120, .5), `<g transform="translate(124 304)"><path d="M-70 0V-28H70V0Z" fill="${wall}"/><path d="M-12 0V-24H12V0Z" fill="${m.lamp('#5C3B2C', '#FFC565')}"/><path d="${bay}" stroke="${wood}" stroke-width="4"/><path d="M-70-26H70" stroke="${wood}" stroke-width="4"/><path d="M-92-24Q-72-30-62-46H62Q72-30 92-24Q0-18-92-24Z" fill="${roof}"/><path d="M-50-46V-62H50V-46Z" fill="${wall}"/><path d="M-42-46V-62M-28-46V-62M-14-46V-62M0-46V-62M14-46V-62M28-46V-62M42-46V-62" stroke="${wood}" stroke-width="3.400"/><path d="M-78-56Q-50-66-34-96H34Q50-66 78-56Q0-50-78-56Z" fill="${roof}"/>`,
      m.snow ? `<path d="M-84-30Q-70-34-62-48H62Q70-34 84-30Q0-26-84-30ZM-70-62Q-48-70-34-98H34Q48-70 70-62Q0-58-70-62Z" fill="${m.t('#FFFFFF')}"/>` : '', `<path d="M-35-97Q-42-110-34-112Q-34-104-28-97ZM35-97Q42-110 34-112Q34-104 28-97Z" fill="${mix(m.t('#E9B43A'), '#FFDD7A', m.L.glow * .5)}"/><path d="M-36-97H36" stroke="${m.t('#2F3A50')}" stroke-width="4"/></g>`)
    land(near, { back: () => {
      const n = near
      for (const [x, y, s] of [[52, 340, .8], [196, 316, .5], [338, 330, .7]]) n.add(n.halo(x, y - 30 * s, 40 * s, .9), `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0H9L6-6H-6ZM-3.500-6V-24H3.500V-6ZM-9-24H9L7-28H-7Z" fill="${n.t('#9BA6B2')}"/><path d="M-6-28V-38H6V-28Z" fill="${n.lamp('#6E7B8A', '#FFC868')}"/><path d="M-12-38Q-4-41 0-48Q4-41 12-38Z" fill="${n.t(n.snow ? '#FFFFFF' : '#87939F')}"/></g>`)
      deer(near, 96, 350, .62, 1, true); deer(near, 342, 372, .7, -1)
    }, front: () => { near.tree(368, 476, 1.02, { seed: 21 }).tree(4, 474, .84, { seed: 22 }); deer(near, 48, 440, .86) } })
  },
  osaka({ far, mid, near }) {
    city(far, -140, 530, 268, { seed: 71, min: 24, max: 108, depth: .5, w: 26 })
    far.haze(-200, 250, 620, .85)
    city(mid, -140, 530, 292, { seed: 77, min: 24, max: 66, depth: .2, w: 32, c: '#8D93A8' })
    const m = mid, g = m.L.glow, st = m.t('#8396AC')
    // 通天阁
    m.add(m.halo(120, 190, 120, .5, '#7FD0FF'), `<g transform="translate(120 306)"><path d="M-30 0L-13-96H13L30 0H20L12-34H-12L-20 0Z" fill="${m.lin([[0, m.t('#B9C7D6')], [1, st]])}"/><path d="M-26-12L18-40M26-12L-18-40M-20-40L15-66M20-40L-15-66M-15-66L12-92M15-66L-12-92" stroke="${m.t('#5B6E86')}" stroke-width="2" fill="none"/><path d="M-11-94V-140H11V-94Z" fill="${m.t('#EDF2F6')}"/><path d="M-6-98V-136H6V-98Z" fill="${mix(m.t('#D8432E'), '#FF6A4A', g)}"/><path d="M-22-140H22L18-158H-18Z" fill="${m.t('#F4F7FA')}"/><path d="M-20-149H20" stroke="${m.lamp('#6F8DAA', '#9FE0FF')}" stroke-width="6"/><path d="M-13-158Q0-172 13-158Z" fill="${mix(m.t('#7FC4E0'), '#8FE4FF', g)}"/><path d="M0-166V-186" stroke="${st}" stroke-width="2.400"/></g>`)
    // 道顿堀的招牌
    const sign = (x: number, y: number, w: number, h: number, c: string, t = '') => m.add(m.halo(x + w / 2, y + h / 2, Math.max(w, h) * 1.4, .55, c), `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${mix(m.t(c), c, g)}"/>${t}`)
    const wall = m.lin([[0, m.t('#A7AEBF')], [1, m.t('#6C7790')]])
    m.add(`<path d="M-120 336V238H-20V262H44V336ZM206 336V252H262V226H340V336ZM340 336V246H470V336Z" fill="${wall}"/>`)
    sign(-14, 268, 24, 40, '#F2B233', `<circle cx="-2" cy="282" r="7" fill="${m.t('#C46A32')}"/><path d="M-9 280q7-7 14 0" stroke="${m.t('#5A2C18')}" stroke-width="3" fill="none"/><path d="M-8 299h13" stroke="${m.t('#8A2B1E')}" stroke-width="3"/>`)
    sign(18, 274, 20, 34, '#3FA7D6'); sign(214, 262, 40, 22, '#F0528A'); sign(268, 236, 30, 44, '#E9432E', `<path d="M283 243q9 8 9 17t-9 13q-9-4-9-13t9-17z" fill="#FFF3D6" opacity=".95"/><circle cx="279.500" cy="258" r="1.800" fill="#5A1410"/><circle cx="286.500" cy="258" r="1.800" fill="#5A1410"/>`); sign(304, 244, 28, 26, '#4BB37C'); sign(346, 256, 24, 46, '#F2B233')
    m.water(318, 372, { glint: 226, seed: 15, c: '#35608F' })
    for (const [x, c] of [[-2, '#F2B233'], [28, '#3FA7D6'], [234, '#F0528A'], [283, '#E9432E'], [318, '#4BB37C']] as const) if (g > .05) m.add(`<rect x="${x - 9}" y="320" width="18" height="44" fill="${m.lin([[0, c, .7 * g], [1, c, 0]])}"/>`)
    land(near, { back: () => {
      const n = near
      n.add(`<path d="M-40 330Q60 352 160 322T400 316" fill="none" stroke="${n.t('#4A3A34')}" stroke-width="1.400"/>`)
      for (const [x, y] of [[-14, 338], [20, 343], [54, 345], [88, 343], [122, 336], [316, 316], [348, 317], [378, 318]]) n.add(n.halo(x, y + 6, 20, .9), `<ellipse cx="${x}" cy="${y + 7}" rx="6.500" ry="8" fill="${mix(n.t('#E9432E'), '#FF7A45', g * .7)}"/><path d="M${x - 4} ${y - .500}h8M${x - 4} ${y + 14.500}h8" stroke="${n.t('#3A2620')}" stroke-width="2"/>`)
    }, front: () => { near.tree(354, 472, 1.04, { seed: 24 }).tree(10, 480, .84, { seed: 26 }) } })
  },
  hiroshima({ far, mid, near }) {
    far.range({ seed: 83, y: 210, h: 104, c: '#7C9CC0', depth: .52, foot: 280, peaks: .7 }).haze(-140, 206, 420, .8).range({ seed: 88, y: 246, h: 60, c: '#6C9C9C', depth: .34, foot: 286, peaks: .9, snow: .35 }).haze(120, 236, 420, .7).water(264, 340, { glint: 122 })
    const m = mid, red = m.lin([[0, m.t('#EE5232')], [1, m.t('#B12C1B')]]), dark = m.t('#2A2F45')
    // 严岛神社的大鸟居
    m.add(`<g transform="translate(122 308)"><path d="M-46 0C-42-30-41-62-41-100H-28C-28-62-27-30-25 0ZM46 0C42-30 41-62 41-100H28C28-62 27-30 25 0Z" fill="${red}"/><path d="M-62 0V-58H-54V0ZM54 0V-58H62V0ZM-20 0V-58H-14V0ZM14 0V-58H20V0Z" fill="${red}"/><path d="M-66-50H-10M10-50H66M-66-24H-10M10-24H66" stroke="${red}" stroke-width="5"/><path d="M-60-82H60V-72H-60Z" fill="${red}"/><path d="M-10-100H10V-82H-10Z" fill="${dark}"/><path d="M-7-98H7V-84H-7Z" fill="${m.t('#E9B44C')}"/><path d="M-78-116Q0-100 78-116L73-100Q0-90-73-100Z" fill="${red}"/><path d="M-84-126Q0-108 84-126L78-114Q0-98-78-114Z" fill="${m.t('#6B4A3A')}"/>${m.snow ? `<path d="M-84-127Q0-109 84-127L82-133Q0-116-82-133Z" fill="${m.t('#FFFFFF')}"/>` : ''}</g>`)
    for (let i = 0; i < 8; i++) m.add(`<rect x="${f(122 - 58 + i * 4)}" y="${311 + i * 3.6}" width="${f(116 - i * 9)}" height="2" rx="1" fill="${m.t('#EE5232')}" opacity="${f(.52 - i * .055)}"/>`)
    mid.ground([[322, 330], [350, 296], [440, 262], [560, 246], [700, 252]], mid.land.far, mid.land.near, .14).grove(366, 640, x => 288 - Math.min(150, x - 366) * .24, 16, .78, .1, 31)
    land(near, { back: () => {
      const n = near
      n.add(n.halo(-10, 316, 80, .7), `<g transform="translate(-14 336)"><path d="M-90 0V-24H64V0Z" fill="${n.t('#FFF8EE')}"/><path d="M-84-4V-18H58V-4Z" fill="${n.lamp('#E9DCC6', '#FFC565')}"/><path d="M-84 6V-24M-64 6V-24M-44 6V-24M-24 6V-24M-4 6V-24M16 6V-24M36 6V-24M58 6V-24" stroke="${n.t('#D8432E')}" stroke-width="4"/><path d="M-98-20Q-84-26-78-40H52Q58-26 74-20Q-10-14-98-20Z" fill="${n.lin([[0, n.t('#8C6A50')], [1, n.t('#56402F')]])}"/>${n.snow ? `<path d="M-92-25Q-82-28-78-42H52Q58-30 68-25Q-10-20-92-25Z" fill="${n.t('#FFFFFF')}"/>` : ''}</g>`)
    }, front: () => { near.tree(354, 472, 1.12, { seed: 34 }).tree(8, 482, .9, { seed: 37 }).tree(398, 430, .9, { seed: 39 }) } })
  },
}

export function landscape(id: string, L: Light, key = id): Layers {
  const p = { far: new Pen(`${key}-a`, L), mid: new Pen(`${key}-b`, L), near: new Pen(`${key}-c`, L) }
  SCENES[id](p)
  return { far: p.far.svg(), mid: p.mid.svg(), near: p.near.svg() }
}

// ———— 天空 ————
/** 天空、太阳、月亮、星星和云。范围和风景一样，也是 VIEW。 */
export function sky(L: Light, date: Date, key = 'sky'): string {
  const p = new Pen(key, L), r = rand(77), [a, b, c, d] = L.sky, h = L.h
  p.add(`<rect x="-140" y="-400" width="670" height="1000" fill="${p.lin([[0, mix(a, '#050B24', .45)], [.4, mix(a, '#050B24', .22)], [.47, a], [.61, b], [.75, c], [.85, d], [1, d]])}"/>`)
  if (L.stars > .02) {
    let s = ''
    for (let i = 0; i < 190; i++) { const y = r() ** 1.3 * 420 - 90, q = r(); s += `<circle cx="${f(r() * 670 - 140)}" cy="${f(y)}" r="${f(.5 + q * q * 1.3)}" opacity="${f(.35 + r() * .65)}"${i % 9 ? '' : ` class="twinkle" style="animation-delay:-${f(r() * 4)}s"`}/>` }
    p.add(`<g fill="#FFFFFF" opacity="${f(L.stars * .95)}">${s}</g>`)
  }
  // 太阳：早上从右边升起，傍晚在左边落下
  if (h > 5.4 && h < 18.4) {
    const t = (h - 5.4) / 13, x = 300 - t * 60, y = 306 - Math.sin(Math.PI * t) * 210, low = 1 - Math.min(1, Math.sin(Math.PI * t) * 1.5), R = 25 + low * 13
    const core = mix('#FFF9E0', h < 12 ? '#FFB27A' : '#FF6B45', low), halo = mix('#FFFFFF', h < 12 ? '#FFC79A' : '#FF8A55', Math.min(1, low * 1.6)), glow = .45 + .55 * low
    p.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 4.4)}" fill="${p.rad([[0, halo, +(.75 * glow).toFixed(2)], [.25, halo, +(.36 * glow).toFixed(2)], [1, halo, 0]])}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(R)}" fill="${p.lin([[0, core], [1, mix(core, '#FFD98A', .35)]])}"/>`)
  } else {
    const ph = moonPhase(date), x = 276, y = 128, R = 23, full = ph > .46 && ph < .54, k = Math.cos(ph * 2 * Math.PI) * R, right = ph < .5
    // 亮的一侧是半圆，另一侧是椭圆弧
    const lit = full ? `M${x} ${y - R}A${R} ${R} 0 1 1 ${x} ${y + R}A${R} ${R} 0 1 1 ${x} ${y - R}Z`
      : `M${x} ${y - R}A${R} ${R} 0 0 ${right ? 1 : 0} ${x} ${y + R}A${f(Math.abs(k))} ${R} 0 0 ${(k > 0) === right ? 0 : 1} ${x} ${y - R}Z`
    p.add(`<circle cx="${x}" cy="${y}" r="110" fill="${p.rad([[0, '#DCE7FF', .5], [.22, '#BFD2FF', .24], [1, '#BFD2FF', 0]])}"/><circle cx="${x}" cy="${y}" r="${R}" fill="#8FA8DC" opacity=".22"/><path d="${lit}" fill="${p.lin([[0, '#FFFDF0'], [1, '#F6E7BE']])}"/>`)
  }
  // 云：上下两层，像霞一样横着
  const cloud = (x: number, y: number, s: number, o: number) => p.add(`<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path d="M-70 10Q-70-2-54-3Q-50-18-32-17Q-22-32-2-28Q12-38 28-27Q44-26 46-12Q66-13 68 2Q70 10 60 10Z" fill="${p.lin([[0, L.cloud[0]], [.55, mix(L.cloud[0], L.cloud[1], .4)], [1, L.cloud[1], .15]])}"/></g>`)
  if (L.phase === 'day' || L.phase === 'dawn') { cloud(58, 176, .82, .95); cloud(206, 146, .5, .8); cloud(352, 232, .9, .9) } else { cloud(66, 186, .8, .5); cloud(340, 236, .9, .45) }
  p.kasumi(-60, 214, 250, .4).kasumi(236, 192, 230, .32)
  return p.svg()
}
