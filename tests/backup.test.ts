import { expect, test } from 'vitest'
import { newCard } from '../src/core/srs'
import { backupDue, exportBackup, parseBackup } from '../src/data/backup'
import { emptySnapshot, openStore } from '../src/data/db'

const now = new Date(2026, 11, 23, 9, 0)
const full = () => ({ ...emptySnapshot(now), cards: [newCard('n5-w001', now)], log: [{ date: '2026-12-23', blocks: 2, reviews: 3 }],
  lessons: [{ lessonId: 'n5-l01', blocksDone: 2 as const, bestScore: null, passed: false }] })

test('round trip keeps everything, dates included', () => {
  const r = parseBackup(exportBackup(full(), now))
  expect(r).toEqual({ ok: true, data: full(), exportedAt: now.toISOString() })
})
test('bad files are refused with a reason', () => {
  const good = JSON.parse(exportBackup(full(), now))
  const reason = (v: unknown) => { const r = parseBackup(typeof v === 'string' ? v : JSON.stringify(v)); return r.ok ? 'ok' : r.reason }
  expect(reason('{"app":')).toBe('corrupt')
  expect(reason('null')).toBe('not-ours')
  expect(reason({ hello: 1 })).toBe('not-ours')
  expect(reason({ ...good, version: 2 })).toBe('newer')
  expect(reason({ ...good, data: { ...good.data, cards: 'x' } })).toBe('corrupt')
  expect(reason({ ...good, data: { ...good.data, cards: [{ id: 'a', due: 'never' }] } })).toBe('corrupt')
  expect(reason({ ...good, data: { ...good.data, settings: { minutes: 99 } } })).toBe('corrupt')
})
test('the wish travels with the backup, and nonsense in its place is refused', () => {
  const data = { ...full(), settings: { ...full().settings, wish: { kind: 'friend' as const, text: '听懂喜欢的歌' }, arrived: 3 } }
  expect(parseBackup(exportBackup(data, now))).toEqual({ ok: true, data, exportedAt: now.toISOString() })
  for (const bad of [{ kind: 'gold', text: 'x' }, { kind: 'exam' }, 'x']) expect(parseBackup(exportBackup({ ...data, settings: { ...data.settings, wish: bad as never } }, now))).toEqual({ ok: false, reason: 'corrupt' })
})
test('reminder after 7 days', () => {
  const s = emptySnapshot(now).settings
  const later = (d: number) => new Date(+now + d * 86_400_000)
  expect(backupDue(s, later(6))).toBe(false)
  expect(backupDue(s, later(7))).toBe(true)
  expect(backupDue({ ...s, lastBackupAt: later(5).toISOString() }, later(7))).toBe(false)
})
test('store keeps data across openings and merges by key', async () => {
  const s = await openStore('t1')
  await s.save({ cards: [newCard('a', now)], settings: { ...emptySnapshot(now).settings, minutes: 30 } })
  await s.save({ cards: [newCard('b', now)], sessions: [{ key: 'k', index: 1, answers: [0], questionIds: ['q'], updatedAt: '' }] })
  await s.save({ dropSessions: ['k'] })
  const snap = await (await openStore('t1')).snapshot(now)
  expect(snap.cards.map(c => c.id)).toEqual(['a', 'b'])
  expect(snap.cards[0].due).toBeInstanceOf(Date)
  expect(snap.settings.minutes).toBe(30)
  expect(snap.sessions).toEqual([])
})
test('a failed restore leaves the old records untouched', async () => {
  const s = await openStore('t2')
  await s.save({ cards: [newCard('a', now)] })
  const bad = { ...full(), cards: [newCard('z', now), { id: undefined } as never] }
  await expect(s.replaceAll(bad)).rejects.toThrow()
  expect((await s.snapshot(now)).cards.map(c => c.id)).toEqual(['a'])
})
