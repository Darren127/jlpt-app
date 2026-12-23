import { useEffect, useState } from 'react'
import { loadKana, loadLevel } from '../content/load'
import type { Grammar, Kana, Kanji, LevelPack, Word } from '../content/types'
import { dayKey } from '../core/today'
import type { DayLog } from '../core/today'

export interface Content {
  kana: Kana[]; pack: LevelPack
  word: (id: string) => Word; kanji: (id: string) => Kanji; grammar: (id: string) => Grammar
}
let cached: Content | null = null

export async function loadContent(): Promise<Content> {
  if (cached) return cached
  const [kana, pack] = await Promise.all([loadKana(), loadLevel('n5')])
  const find = <T extends { id: string }>(rows: T[]) => {
    const m = new Map(rows.map(r => [r.id, r]))
    return (id: string) => { const r = m.get(id); if (!r) throw new Error(`内容缺少 ${id}`); return r }
  }
  return (cached = { kana, pack: pack!, word: find(pack!.words), kanji: find(pack!.kanji), grammar: find(pack!.grammar) })
}

export function useContent(): Content | null {
  const [c, set] = useState(cached)
  useEffect(() => { if (!c) void loadContent().then(set) }, [c])
  return c
}

export function useRoute(): string[] {
  const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const [route, set] = useState(read)
  useEffect(() => {
    const f = () => { set(read()); window.scrollTo?.(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return route
}

export const go = (to: string) => { location.hash = `#/${to}` }

export function addToday(log: DayLog[], add: Partial<Omit<DayLog, 'date'>>, now = new Date()): DayLog {
  const date = dayKey(now)
  const old = log.find(l => l.date === date) ?? { date, blocks: 0, reviews: 0 }
  return { date, blocks: old.blocks + (add.blocks ?? 0), reviews: old.reviews + (add.reviews ?? 0) }
}
