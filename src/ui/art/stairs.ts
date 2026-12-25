import { mix, type Light } from './light'
import { Pen, rand } from './pen'

/** 闯关的画面：神社的石阶。每答对一题上一级，点亮一盏灯，天也慢慢黑下来。up 是往上多画的天空，顶栏叠在那里。 */
export const CLIMB = { w: 390, h: 244, up: 56 }
const f = (v: number) => +v.toFixed(1)
/** 第 n 级的脚下位置 */
export const step = (n: number, total: number) => ({ x: 44 + (n * 262) / total, y: 200 - (n * 84) / total })

export function stairs(L: Light, solved: number, total: number): string {
  const p = new Pen('climb', L), { w, h, up } = CLIMB, r = rand(31), [a, b, c, d] = L.sky
  p.add(`<rect y="${-up}" width="${w}" height="${h + up}" fill="${p.lin([[0, a], [.38, b], [.7, c], [1, d]])}"/>`)
  if (L.stars > .02) p.add(`<g fill="#fff" opacity="${f(L.stars)}">${Array.from({ length: 46 }, (_, i) => `<circle cx="${f(r() * w)}" cy="${f(r() * 170 - up)}" r="${f(.5 + r() * 1.1)}"${i % 6 ? '' : ` class="twinkle" style="animation-delay:-${f(r() * 4)}s"`}/>`).join('')}</g>`)
  // 月亮跟着往上升
  const my = 118 - (solved / total) * 92
  p.add(`<circle cx="96" cy="${f(my)}" r="58" fill="${p.rad([[0, '#FFF3C9', .5 * L.glow], [.3, '#FFE6AE', .2 * L.glow], [1, '#FFE6AE', 0]])}"/><circle cx="96" cy="${f(my)}" r="17" fill="#FFF8DC" opacity="${f(.35 + .65 * L.glow)}"/>`)
  p.range({ seed: 14, y: 128, h: 52, c: '#7E9FC4', depth: .55, foot: 180 }).haze(-60, 128, 300, .7).range({ seed: 9, y: 158, h: 44, c: '#5E8A8C', depth: .3, foot: 210 })
  p.grove(-20, 190, x => 190 - x * .1, 21, .95, .14, 4).grove(196, 420, x => 150 - (x - 196) * .16, 25, 1, .08, 8)
  // 山坡
  p.add(`<path d="M-10 214C60 200 130 168 210 138S330 98 400 88V240H-10Z" fill="${p.lin([[0, p.t(p.land.hill, .06)], [1, p.t(p.land.deep)]])}"/>`)
  // 台阶顶上的鸟居
  const top = step(total, total)
  p.add(p.halo(top.x + 22, top.y - 34, 92, .55)).torii(top.x + 20, top.y + 4, 1.04, 0)
  // 石阶：从远到近一级一级盖上来
  const stone = p.t('#C9CBD0'), shade = p.t('#858B97'), dark = p.t('#5D6472'), gap = 262 / total
  for (let i = total; i >= 0; i--) {
    const { x, y } = step(i, total), x0 = f(x - gap * .62), x1 = i === total ? 420 : f(x + gap * .62)
    p.add(`<path d="M${x0} ${f(y)}H${x1}V${h + 10}H${x0}Z" fill="${p.lin([[0, shade], [.5, dark], [1, mix(dark, '#10131F', .3)]])}"/><path d="M${x0} ${f(y)}H${x1}V${f(y + 5.5)}H${x0}Z" fill="${stone}"/><path d="M${x0} ${f(y + 5.5)}H${x1}" stroke="${dark}" stroke-width="1" opacity=".6"/>`)
    if (p.snow) p.add(`<path d="M${f(x - gap * .66)} ${f(y + 2)}Q${f(x - gap * .5)} ${f(y - 5)} ${f(x - gap * .1)} ${f(y - 3)}T${f(x + gap * .6)} ${f(y - 1)}L${f(x + gap * .6)} ${f(y + 3)}Z" fill="${p.t('#FFFFFF')}"/>`)
    else if (i % 2) p.add(`<path d="M${x0} ${f(y + 5)}q4 5 8 1t7 1V${f(y + 3)}H${x0}Z" fill="${p.t('#7FA45C')}"/>`)
  }
  // 路边的灯：走过的亮着
  for (let i = 1; i <= total; i++) {
    const { x, y } = step(i, total), lx = x - gap * .36, on = i <= solved, s = .3
    if (on) p.add(`<circle cx="${f(lx)}" cy="${f(y - 12)}" r="26" fill="${p.rad([[0, '#FFC861', .7], [.4, '#FFB347', .26], [1, '#FFB347', 0]])}"/>`)
    p.add(`<g transform="translate(${f(lx)} ${f(y)}) scale(${s})"><path d="M-17-6L-19.500-63H19.500L17-6Z" fill="${on ? p.rad([[0, '#FFFBE0'], [.5, '#FFE08A'], [1, '#FFAE45']], .5, .6, .7) : p.t('#D8D3C8')}"/><path d="M-23 1L-19-7H19L23 1ZM-25-62H25L19-72H-19Z" fill="${p.t('#4A2F2A')}"/><path d="M-17-6L-19.500-63M19.500-63L17-6" stroke="${p.t('#4A2F2A')}" stroke-width="5"/></g>`)
  }
  p.add(`<rect y="${h - 26}" width="${w}" height="26" fill="${p.lin([[0, '#0A1430', 0], [1, '#0A1430', .28]])}"/>`)
  return p.svg()
}
