import data from '../../content/daruma.json'
import type { JaText } from '../content/types'
import { seasonOf } from './season'
import { dayKey, type DayLog } from './today'

/** 达摩说的一句话。编号就是它在 content/daruma.json 里的位置，录音也用同一个编号。 */
export interface Line { id: string; ja: JaText; zh: string; audio: string }
type Row = string[]
const line = (id: string, [ja, zh]: Row): Line => ({ id, ja, zh, audio: `audio/d-${id}.mp3` })
const rows = (id: string, list: Row[]) => list.map((r, i) => line(`${id}-${i}`, r))

type Greet = keyof typeof data.greet
const G = Object.fromEntries(Object.entries(data.greet).map(([k, v]) => [k, rows(`greet-${k}`, v)])) as Record<Greet, Line[]>
const SEASON = Object.fromEntries(Object.entries(data.season).map(([k, v]) => [k, rows(`season-${k}`, v)])) as Record<keyof typeof data.season, Line[]>
const POKE = rows('poke', data.poke), DAILY = rows('daily', data.daily)
export const RIGHT = rows('right', data.right), WRONG = rows('wrong', data.wrong)
export const SAY = Object.fromEntries(Object.entries(data.say).map(([k, v]) => [k, line(`say-${k}-0`, v[0])])) as Record<keyof typeof data.say, Line>
const DAYS = Object.fromEntries(Object.entries(data.days).map(([k, v]) => [k, line(`days-${k}`, v)]))

export interface Letter { ja: JaText; jaZh: string; zh: string[]; audio: string }
export const LETTERS = Object.fromEntries(Object.entries(data.letters).map(([k, v]) => [k, { ...v, audio: `audio/d-letters-${k}.mp3` }])) as Record<string, Letter>

/** 所有录音，没有网络时达摩也能说话 */
export const DARUMA_AUDIO = [...Object.values(G).flat(), ...Object.values(SEASON).flat(), ...POKE, ...DAILY, ...Object.values(SAY), ...Object.values(DAYS), ...Object.values(LETTERS)].map(l => l.audio)

/** 每天换一个，同一天里不变 */
const DAY = 86_400_000
const dayNo = (d: Date) => Math.floor((+new Date(d.getFullYear(), d.getMonth(), d.getDate()) - +new Date(2024, 0, 1)) / DAY + .5)
export const pick = <T,>(list: T[], n: number): T => list[((n % list.length) + list.length) % list.length]

export interface Moment {
  now: Date; log: DayLog[]
  /** 刚走到新的一站；刚点亮一盏灯 */
  arrived?: boolean; lit?: boolean
  /** 今天的事都做完了；N5 走完了，两只眼睛都有了 */
  done?: boolean; both?: boolean
  reviews: number; test?: boolean
  /** 离印章还有几课 */
  left: number
}
/** 离上次学习过了几天。今天学过是 0，从没学过是 null。 */
export function daysAway(log: DayLog[], now: Date): number | null {
  const last = log.filter(l => l.blocks || l.reviews || l.kana || l.games || l.tests).map(l => l.date).sort().at(-1)
  if (!last) return null
  const [y, m, d] = last.split('-').map(Number)
  return Math.max(0, Math.round((+new Date(now.getFullYear(), now.getMonth(), now.getDate()) - +new Date(y, m - 1, d)) / DAY))
}

/** 打开地图时达摩想说的话，最想说的在前面。点它一下就说下一句。 */
export function talk(m: Moment): Line[] {
  const n = dayNo(m.now), h = m.now.getHours(), away = daysAway(m.log, m.now), out: Line[] = []
  const say = (k: Greet) => out.push(pick(G[k], n))
  if (away === null) say('first')
  if (m.arrived) say('arrive')
  else if (m.lit) say('lit')
  if (m.both) out.push(SAY.both)
  if (m.done) say('done')
  else if (away !== null && away >= 3) say('back')
  const special = DAYS[dayKey(m.now).slice(5)]
  if (special) out.push(special)
  if (h >= 23 || h < 4) say('late')
  else if (!m.done && away !== null && away < 3) say(h < 10 ? 'morning' : h < 17 ? 'day' : 'evening')
  if (!m.done) { if (m.test) say('test'); if (m.left === 1) say('near'); if (m.reviews) say('review') }
  out.push(pick(DAILY, n), pick(SEASON[seasonOf(m.now)], n))
  return out
}
/** 说完想说的，再点就随便聊两句 */
export const chat = (i: number): Line => pick(POKE, i)

export type Outfit = 'scarf' | 'santa' | 'mikan' | 'petal' | 'straw' | 'leaf' | 'nightcap'
/** 达摩今天的打扮 */
export function outfit(now: Date): Outfit {
  const day = dayKey(now).slice(5), h = now.getHours()
  if (day === '12-24' || day === '12-25') return 'santa'
  if (day >= '01-01' && day <= '01-03') return 'mikan'
  if (h >= 23 || h < 4) return 'nightcap'
  return ({ winter: 'scarf', spring: 'petal', summer: 'straw', autumn: 'leaf' } as const)[seasonOf(now)]
}
