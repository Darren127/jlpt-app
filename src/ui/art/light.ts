/**
 * 光：天色跟着现在的时间变，草木跟着日本的季节变。
 * 所有风景都先用白天的颜色画，再由这里统一打光，所以任何时刻的颜色都是协调的。
 */
import { seasonOf, type Season } from '../../core/season'
export type { Season }
export type Rgb = [number, number, number]

export const rgb = (h: string): Rgb => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb
const hex = (c: Rgb) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
const mixRgb = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb
export const mix = (a: string, b: string, t: number) => hex(mixRgb(rgb(a), rgb(b), t))

interface Key { h: number; sky: [string, string, string, string]; light: string; haze: string; glow: number; stars: number; cloud: [string, string] }
/** 一天里的几个时刻，中间的时间平滑过渡 */
const DAY: Key[] = [
  { h: 0, sky: ['#070F33', '#0F1F55', '#1E3A7A', '#3D6499'], light: '#4B62A2', haze: '#28457F', glow: 1, stars: 1, cloud: ['#4A6AA8', '#223C78'] },
  { h: 4.6, sky: ['#0A1440', '#1B2C6B', '#3D5596', '#7E86B4'], light: '#5E74B2', haze: '#4A5C98', glow: 1, stars: .8, cloud: ['#7D86BC', '#33468A'] },
  { h: 5.7, sky: ['#2A3C7E', '#6E6BA8', '#D79AA8', '#FFD0A0'], light: '#B4A6C8', haze: '#B89DBB', glow: .8, stars: .25, cloud: ['#FFC9B0', '#9A83B4'] },
  { h: 6.6, sky: ['#5C8FCB', '#A3BFDF', '#F6D3C2', '#FFE7B9'], light: '#FFE2CB', haze: '#EFD3CC', glow: .3, stars: 0, cloud: ['#FFF3E4', '#F1C6BA'] },
  { h: 8.6, sky: ['#2B79C7', '#66ACE0', '#B2DCF1', '#ECF8F3'], light: '#FFFAF0', haze: '#CDE6F1', glow: 0, stars: 0, cloud: ['#FFFFFF', '#CFE4F2'] },
  { h: 13, sky: ['#1766BC', '#4FA0DD', '#A2D5F0', '#E6F5F4'], light: '#FFFFFF', haze: '#C6E2F0', glow: 0, stars: 0, cloud: ['#FFFFFF', '#C6DFF0'] },
  { h: 16, sky: ['#3479BF', '#83B4DA', '#EFDDBB', '#FFE5A8'], light: '#FFEFD0', haze: '#EBDCC2', glow: .1, stars: 0, cloud: ['#FFF8E6', '#E9CFB4'] },
  { h: 17.6, sky: ['#36427F', '#A5567F', '#F2845C', '#FFCB6B'], light: '#FFCDAE', haze: '#DE9487', glow: .6, stars: 0, cloud: ['#FFC48A', '#B9607F'] },
  { h: 18.7, sky: ['#141D4E', '#3A3878', '#8E5A8F', '#EE9F82'], light: '#A794C4', haze: '#6A5F99', glow: .95, stars: .4, cloud: ['#C9809A', '#4A4384'] },
  { h: 20, sky: ['#080F36', '#12235C', '#264481', '#4E6FA3'], light: '#5067A8', haze: '#2C4A85', glow: 1, stars: 1, cloud: ['#5674B0', '#273F7D'] },
  { h: 24, sky: ['#070F33', '#0F1F55', '#1E3A7A', '#3D6499'], light: '#4B62A2', haze: '#28457F', glow: 1, stars: 1, cloud: ['#4A6AA8', '#223C78'] },
]
export type Phase = 'dawn' | 'day' | 'dusk' | 'night'
export interface Light extends Omit<Key, 'h'> { h: number; season: Season; phase: Phase; /** 把白天的颜色变成现在的颜色；depth 0 是眼前，1 是天边 */ tone: (c: string, depth?: number) => string }

export const phaseAt = (h: number): Phase => (h >= 5 && h < 7.6 ? 'dawn' : h >= 7.6 && h < 16.8 ? 'day' : h >= 16.8 && h < 19.2 ? 'dusk' : 'night')

export function lightAt(h: number, season: Season): Light {
  const i = Math.max(1, DAY.findIndex(k => k.h >= h)), a = DAY[i - 1], b = DAY[i], t = (h - a.h) / (b.h - a.h)
  const m = (x: string, y: string) => mix(x, y, t), n = (x: number, y: number) => x + (y - x) * t
  const light = m(a.light, b.light), haze = m(a.haze, b.haze), k = rgb(light), lift = .1 * n(a.glow, b.glow)
  return {
    h, season, phase: phaseAt(h), light, haze, sky: a.sky.map((c, j) => m(c, b.sky[j])) as Key['sky'],
    glow: n(a.glow, b.glow), stars: n(a.stars, b.stars), cloud: [m(a.cloud[0], b.cloud[0]), m(a.cloud[1], b.cloud[1])],
    tone: (c, depth = 0) => hex(mixRgb(mixRgb(rgb(c).map((v, j) => (v * k[j]) / 255) as Rgb, k, lift), rgb(haze), Math.min(1, depth))),
  }
}
/** 现在的光。每 10 分钟才变一次，免得画面一直重画。 */
export function lightNow(d: Date): Light {
  return lightAt(d.getHours() + Math.floor(d.getMinutes() / 10) / 6, seasonOf(d))
}

/** 月亮的圆缺，0 和 1 是新月，0.5 是满月 */
export function moonPhase(d: Date): number {
  const days = (d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000
  return ((days / 29.530588853) % 1 + 1) % 1
}

const lum = (c: string) => { const [r, g, b] = rgb(c).map(v => (v / 255 <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b }
/** 把天空的颜色压暗，直到上面的白字看得清 */
export function under(c: string, ratio = 5): string {
  for (let t = 0; t < 1; t += .05) { const m = mix(c, '#0A1636', t); if (1.05 / (lum(m) + .05) >= ratio) return m }
  return '#0A1636'
}
