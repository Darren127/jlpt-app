import { expect, test } from 'vitest'
import { N5_STATIONS, n5Done, passedSet, stamped, STATIONS, stationOf, walked } from '../src/core/trip'
import { lightAt } from '../src/ui/art/light'
import { landscape, sky, spotsOf } from '../src/ui/art/scenes'
import { seal } from '../src/ui/art/seal'
import { stairs } from '../src/ui/art/stairs'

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
test('every station has its own scenery and stamp, at any hour of any season', () => {
  const noon = lightAt(13, 'spring')
  expect(new Set(STATIONS.map(s => landscape(s.id, noon, 'a').far + landscape(s.id, noon, 'a').mid)).size).toBe(STATIONS.length)
  expect(new Set(STATIONS.map(s => seal(s.id, s.ja, 'red'))).size).toBe(STATIONS.length)
  for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) for (const h of [0, 5.5, 13, 17.7, 21]) {
    const L = lightAt(h, season)
    expect(sky(L, new Date(2026, 5, 1), 'a')).not.toMatch(/undefined|NaN/)
    expect(stairs(L, 3, 8)).not.toMatch(/undefined|NaN/)
    for (const s of STATIONS) { const v = landscape(s.id, L, 'a'); expect(v.far + v.mid + v.near).not.toMatch(/undefined|NaN/) }
  }
})
test('there is a place on the road for every lamp', () => {
  for (const s of STATIONS) expect(spotsOf(s.ids.length)).toHaveLength(s.ids.length)
})
