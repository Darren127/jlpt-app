import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { loadKana, loadLevel } from '../src/content/load'
import { memory, reiwa } from '../src/core/letter'
import { seasonOf } from '../src/core/season'
import { newCard } from '../src/core/srs'
import { STATIONS } from '../src/core/trip'
import { chat, DARUMA_AUDIO, daysAway, LETTERS, outfit, talk, type Moment } from '../src/core/voice'
import { lightAt, phaseAt, rgb, under } from '../src/ui/art/light'

const at = (m: number, d: number, h = 12) => new Date(2026, m - 1, d, h)
const studied = (date: string) => [{ date, blocks: 1, reviews: 0 }]
const say = (o: Partial<Moment>) => talk({ now: at(6, 10), log: studied('2026-06-10'), reviews: 0, left: 3, ...o }).map(l => l.id)

test('the first thing the daruma says fits the moment', () => {
  expect(say({ log: [] })[0]).toBe('greet-first-0')
  expect(say({ arrived: true })[0]).toBe('greet-arrive-0')
  expect(say({ lit: true })[0]).toBe('greet-lit-0')
  expect(say({ done: true })[0]).toMatch(/^greet-done/)
  expect(say({ done: true, both: true })[0]).toBe('say-both-0')
  expect(say({ now: at(6, 10, 7) })[0]).toMatch(/^greet-morning/)
  expect(say({ now: at(6, 10, 20) })[0]).toMatch(/^greet-evening/)
  expect(say({ now: at(6, 10, 23) })[0]).toMatch(/^greet-late/)
  expect(say({ now: at(12, 25), log: studied('2026-12-25') })[0]).toBe('days-12-25')
})
test('coming back after some days is met with a welcome, not a reproach', () => {
  expect(daysAway(studied('2026-06-07'), at(6, 10))).toBe(3)
  expect(daysAway([], at(6, 10))).toBeNull()
  expect(say({ log: studied('2026-06-07') })[0]).toMatch(/^greet-back/)
  expect(say({ log: studied('2026-06-08') })[0]).toMatch(/^greet-day/)
})
test('it always has something more to say, and never the same line twice in a row', () => {
  const lines = say({ test: true, reviews: 4, left: 1 })
  expect(new Set(lines).size).toBe(lines.length)
  expect(lines).toEqual(expect.arrayContaining(['greet-test-0', 'greet-near-0', 'greet-review-0']))
  for (let i = 0; i < 20; i++) expect(chat(i).id).not.toBe(chat(i + 1).id)
})
test('every line has a recording', () => {
  expect(DARUMA_AUDIO.length).toBeGreaterThan(60)
  expect(DARUMA_AUDIO.filter(a => !existsSync(`public/${a}`))).toEqual([])
})
test('it dresses for the day', () => {
  expect(outfit(at(12, 25))).toBe('santa')
  expect(outfit(at(1, 2))).toBe('mikan')
  expect(outfit(at(6, 10, 23))).toBe('nightcap')
  expect([1, 4, 7, 10].map(m => outfit(at(m, 15)))).toEqual(['scarf', 'petal', 'straw', 'leaf'])
  expect([2, 3, 5, 6, 8, 9, 11, 12].map(m => seasonOf(at(m, 1)))).toEqual(['winter', 'spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter'])
})
test('every station has a letter, with true numbers in it', async () => {
  for (const s of STATIONS) expect(LETTERS[s.id].zh.length).toBeGreaterThan(0)
  const pack = (await loadLevel('n5'))!, kana = await loadKana(), tokyo = STATIONS.find(s => s.id === 'tokyo')!
  const cards = [{ ...newCard('n5-w003', at(6, 1)), lapses: 2 }, { ...newCard('n5-w090', at(6, 1)), lapses: 9 }]
  const states = tokyo.ids.map((lessonId, i) => ({ lessonId, blocksDone: 4 as const, bestScore: 1, passed: true, passedAt: `2026-06-0${i + 1}` }))
  expect(memory(tokyo, pack, kana, cards, states)).toEqual({ words: 80, kanji: 10, grammar: 10, kana: 0, date: '2026-06-05', hardest: { ja: pack.words[2].surface, zh: pack.words[2].meaning, times: 2 } })
  // 以前通过的课没有记下日子，就不写日子
  expect(memory(tokyo, pack, kana, [], states.map(({ passedAt: _, ...s }) => s))).not.toHaveProperty('date')
  expect(memory(STATIONS[0], pack, kana, [], [])).toMatchObject({ words: 0, kana: kana.filter(k => k.lesson <= 6).length })
})
test('Japanese dates', () => {
  expect(reiwa('2026-12-25')).toBe('令和八年十二月二十五日')
  expect(reiwa('2027-10-01')).toBe('令和九年十月一日')
  expect(reiwa('2030-02-20')).toBe('令和十二年二月二十日')
})
test('white text on the sky is readable at any hour', () => {
  const lum = (c: string) => { const [r, g, b] = rgb(c).map(v => (v / 255 <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b }
  for (let h = 0; h < 24; h += .5) for (const c of lightAt(h, 'summer').sky.slice(0, 2)) expect(1.05 / (lum(under(c)) + .05)).toBeGreaterThanOrEqual(4.99)
  expect([3, 6, 12, 18, 22].map(phaseAt)).toEqual(['night', 'dawn', 'day', 'dusk', 'night'])
})
