import type { Kana, LevelPack } from '../content/types'
import type { Card } from './srs'
import type { LessonState } from './today'
import type { Station } from './trip'

export interface Memory { words: number; kanji: number; grammar: number; kana: number; /** 忘过最多次的那一个 */ hardest?: { ja: string; zh: string; times: number }; /** 盖上印章的日子 YYYY-MM-DD */ date?: string }

/** 走完一站以后，信里写的真实数字 */
export function memory(s: Station, pack: LevelPack, kana: Kana[], cards: Card[], states: LessonState[]): Memory {
  const lessons = pack.lessons.filter(l => s.ids.includes(l.id)), chars = kana.filter(k => s.ids.includes(`kana-${k.lesson}`))
  const words = pack.words.filter(w => lessons.some(l => l.wordIds.includes(w.id)))
  const lapses = new Map(cards.map(c => [c.id, c.lapses]))
  const known = [...words.map(w => ({ id: w.id, ja: w.surface, zh: w.meaning })), ...chars.map(k => ({ id: k.id, ja: k.char, zh: k.romaji }))]
  const top = known.map(k => ({ ja: k.ja, zh: k.zh, times: lapses.get(k.id) ?? 0 })).sort((a, b) => b.times - a.times)[0]
  const days = s.ids.map(id => states.find(x => x.lessonId === id)?.passedAt)
  return {
    words: words.length, kanji: lessons.flatMap(l => l.kanjiIds).length, grammar: lessons.flatMap(l => l.grammarIds).length, kana: chars.length,
    ...(top?.times && { hardest: top }), ...(days.every(d => d) && { date: (days as string[]).sort().at(-1) }),
  }
}

const N = [...'〇一二三四五六七八九']
const kan = (n: number) => (n >= 10 ? (n >= 20 ? N[Math.floor(n / 10)] : '') + '十' : '') + (n % 10 || n === 0 ? N[n % 10] : '')
/** 日本的日期写法：令和八年十二月二十五日 */
export function reiwa(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return `令和${kan(y - 2018)}年${kan(m)}月${kan(d)}日`
}
