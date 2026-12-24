import { expect, test } from 'vitest'
import { N5_STATIONS, n5Done, passedSet, stamped, STATIONS, stationOf, walked } from '../src/core/trip'
import { landscape, seal } from '../src/ui/art/svg'

const pass = (...ids: string[]) => ids.map(lessonId => ({ lessonId, passed: true }))
test('ten N5 stops of five lessons, after two kana villages', () => {
  expect(N5_STATIONS.map(s => `${s.from}-${s.to}`).slice(0, 2)).toEqual(['1-5', '6-10'])
  expect(N5_STATIONS.at(-1)!.ids.at(-1)).toBe('n5-l50')
  expect(stationOf('n5-l06')!.zh).toBe('横滨')
  expect(stationOf('kana-7')!.zh).toBe('片假名村')
})
test('stamps count passed lessons only; passing the kana test finishes both villages', () => {
  const p = passedSet([...pass('n5-l01', 'n5-l02'), { lessonId: 'n5-l03', passed: false }], true)
  expect(walked(N5_STATIONS[0], p)).toBe(2)
  expect(stamped(N5_STATIONS[0], p)).toBe(false)
  expect(stamped(STATIONS[0], p)).toBe(true)
  expect(n5Done(passedSet(pass(...N5_STATIONS.flatMap(s => s.ids)), true))).toBe(true)
})
test('every station has its own scenery and stamp', () => {
  expect(new Set(STATIONS.map(s => landscape(s.id))).size).toBe(STATIONS.length)
  for (const s of STATIONS) { expect(seal(s.id, s.ja, 'red')).not.toContain('undefined'); expect(landscape(s.id)).not.toMatch(/undefined|NaN/) }
})
