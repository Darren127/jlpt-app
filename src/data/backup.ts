import { LISTS, WISHES, type Settings, type Snapshot } from './db'

const VERSION = 1
export const BACKUP_DAYS = 7

export type ParsedBackup =
  | { ok: true; data: Snapshot; exportedAt: string }
  | { ok: false; reason: 'corrupt' | 'not-ours' | 'newer' }

export function exportBackup(data: Snapshot, now: Date): string {
  return JSON.stringify({ app: 'jlpt-app', version: VERSION, exportedAt: now.toISOString(), data })
}

const isDate = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const KEYS: Record<(typeof LISTS)[number], string> = { cards: 'id', lessons: 'lessonId', log: 'date', sessions: 'key', reports: 'at', stats: 'type' }

function validSettings(s: Settings | undefined): boolean {
  return !!s && [10, 15, 30].includes(s.minutes) && ['auto', 'always', 'tap'].includes(s.furigana)
    && [undefined, 'normal', 'slow'].includes(s.speed) && [undefined, true, false].includes(s.sound) && typeof s.kanaPassed === 'boolean'
    && (s.wish == null || (WISHES.includes(s.wish.kind) && typeof s.wish.text === 'string')) && ['undefined', 'number'].includes(typeof s.arrived)
    && isDate(s.firstUseAt) && (s.lastBackupAt === null || isDate(s.lastBackupAt))
}

export function parseBackup(text: string): ParsedBackup {
  let raw: any
  try { raw = JSON.parse(text) } catch { return { ok: false, reason: 'corrupt' } }
  if (raw?.app !== 'jlpt-app') return { ok: false, reason: 'not-ours' }
  if (typeof raw.version === 'number' && raw.version > VERSION) return { ok: false, reason: 'newer' }
  const d = raw.data
  const good = isDate(raw.exportedAt) && d && validSettings(d.settings)
    && LISTS.every(n => Array.isArray(d[n]) && d[n].every((row: any) => typeof row?.[KEYS[n]] === 'string'))
    && d.cards.every((c: any) => isDate(c.due) && (c.last_review === undefined || isDate(c.last_review)) && Number.isFinite(c.stability))
  if (!good) return { ok: false, reason: 'corrupt' }
  const cards = d.cards.map((c: any) => ({ ...c, due: new Date(c.due), ...(c.last_review && { last_review: new Date(c.last_review) }) }))
  return { ok: true, data: { ...d, cards }, exportedAt: raw.exportedAt }
}

export function backupDue(s: Settings, now: Date): boolean {
  return +now - Date.parse(s.lastBackupAt ?? s.firstUseAt) >= BACKUP_DAYS * 86_400_000
}
