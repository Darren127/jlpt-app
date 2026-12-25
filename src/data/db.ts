import { openDB, type DBSchema } from 'idb'
import type { Question } from '../content/types'
import type { Card } from '../core/srs'
import type { DayLog, LessonState, Minutes } from '../core/today'

export interface Settings {
  minutes: Minutes; furigana: 'auto' | 'always' | 'tap'; kanaPassed: boolean
  /** 语速。旧记录里没有这一项，当作正常。 */
  speed?: 'normal' | 'slow'
  /** 音效。没有这一项就是开着。 */
  sound?: boolean
  /** 对达摩许的愿。null 是「以后再说」；没有这一项就是还没问过。 */
  wish?: Wish | null
  /** 走到过的最远一站，第一次走到时雾会散开 */
  arrived?: number
  firstUseAt: string; lastBackupAt: string | null
}
export const WISHES = ['exam', 'travel', 'friend', 'other'] as const
export interface Wish { kind: (typeof WISHES)[number]; text: string }
/** 做到一半的测验。五十音的题目是随机出的，所以连题目一起存。 */
export interface Session { key: string; index: number; answers: number[]; questionIds: string[]; questions?: Question[]; updatedAt: string }
export interface Report { itemId: string; note: string; at: string }
/** 每种题型的累计成绩，用来找最弱的题型 */
export interface TypeStat { type: string; right: number; total: number }

export interface Snapshot {
  cards: Card[]; lessons: LessonState[]; log: DayLog[]; sessions: Session[]; reports: Report[]; stats: TypeStat[]
  settings: Settings
}
export type Patch = Partial<Snapshot> & { dropSessions?: string[] }

export const LISTS = ['cards', 'lessons', 'log', 'sessions', 'reports', 'stats'] as const

type StoreName = (typeof LISTS)[number] | 'settings'
const ALL: StoreName[] = [...LISTS, 'settings']

interface Schema extends DBSchema {
  cards: { key: string; value: Card }
  lessons: { key: string; value: LessonState }
  log: { key: string; value: DayLog }
  sessions: { key: string; value: Session }
  reports: { key: string; value: Report }
  stats: { key: string; value: TypeStat }
  settings: { key: string; value: Settings }
}

export const emptySnapshot = (now: Date): Snapshot => ({
  cards: [], lessons: [], log: [], sessions: [], reports: [], stats: [],
  settings: { minutes: 15, furigana: 'auto', kanaPassed: false, speed: 'normal', firstUseAt: now.toISOString(), lastBackupAt: null },
})

export interface Store {
  snapshot(now: Date): Promise<Snapshot>
  /** 按编号合并。整批在一个事务里，要么全部写入，要么全部不写。 */
  save(patch: Patch): Promise<void>
  replaceAll(s: Snapshot): Promise<void>
}

export async function openStore(name = 'jlpt-app'): Promise<Store> {
  const db = await openDB<Schema>(name, 1, {
    upgrade(d) {
      d.createObjectStore('cards', { keyPath: 'id' })
      d.createObjectStore('lessons', { keyPath: 'lessonId' })
      d.createObjectStore('log', { keyPath: 'date' })
      d.createObjectStore('sessions', { keyPath: 'key' })
      d.createObjectStore('reports', { keyPath: 'at' })
      d.createObjectStore('stats', { keyPath: 'type' })
      d.createObjectStore('settings')
    },
  })

  async function write(patch: Patch, clear: boolean) {
    const tx = db.transaction(ALL, 'readwrite')
    const ops: Promise<unknown>[] = [tx.done]
    try {
      for (const name of LISTS) {
        const os = tx.objectStore(name)
        if (clear) ops.push(os.clear())
        for (const row of patch[name] ?? []) ops.push((os.put as (v: unknown) => Promise<unknown>)(row))
      }
      for (const key of patch.dropSessions ?? []) ops.push(tx.objectStore('sessions').delete(key))
      if (patch.settings) ops.push(tx.objectStore('settings').put(patch.settings, 'main'))
    } catch (e) {
      tx.abort()
      await Promise.allSettled(ops)
      throw e
    }
    await Promise.all(ops)
  }

  return {
    async snapshot(now) {
      const tx = db.transaction(ALL)
      const [cards, lessons, log, sessions, reports, stats, settings] = await Promise.all([
        tx.objectStore('cards').getAll(), tx.objectStore('lessons').getAll(), tx.objectStore('log').getAll(),
        tx.objectStore('sessions').getAll(), tx.objectStore('reports').getAll(), tx.objectStore('stats').getAll(),
        tx.objectStore('settings').get('main'),
      ])
      return { cards, lessons, log, sessions, reports, stats, settings: settings ?? emptySnapshot(now).settings }
    },
    save: patch => write(patch, false),
    replaceAll: s => write(s, true),
  }
}
