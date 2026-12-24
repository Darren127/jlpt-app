import { expect, test } from 'vitest'
import { streak, week } from '../src/core/streak'
import { dayKey, type DayLog } from '../src/core/today'

const now = new Date(2026, 11, 24, 9) // 星期四
const ago = (n: number, over: Partial<DayLog> = { blocks: 1 }): DayLog => ({ date: dayKey(new Date(2026, 11, 24 - n)), blocks: 0, reviews: 0, ...over })
const run = (...days: number[]) => streak(days.map(d => ago(d)), now)

test('counts days in a row, and today is not over yet', () => {
  expect(streak([], now)).toBe(0)
  expect(run(0)).toBe(1)
  expect(run(0, 1, 2)).toBe(3)
  expect(run(1, 2)).toBe(2)
})
test('one missed day in seven does not break it and is not counted', () => {
  expect(run(0, 2, 3)).toBe(3)
  expect(run(2, 3)).toBe(2)
  expect(run(0, 1, 4)).toBe(2) // 连漏两天就断
  expect(run(0, 2, 4, 5)).toBe(2) // 7 天内漏了两次
  expect(run(0, 2, 3, 4, 5, 6, 7, 9)).toBe(8) // 隔了 7 天，可以再漏一次
  expect(run(0, 2, 3, 4, 5, 6, 8)).toBe(6)
})
test('reviews, kana, games and tests all count; an empty row does not', () => {
  expect(streak([ago(0, { reviews: 1 }), ago(1, { kana: 1 }), ago(2, { games: 1 }), ago(3, { tests: 1 })], now)).toBe(4)
  expect(streak([ago(0, {})], now)).toBe(0)
})
test('across a year boundary and after the clock moved back', () => {
  expect(streak([{ date: '2027-01-01', blocks: 1, reviews: 0 }, { date: '2026-12-31', blocks: 1, reviews: 0 }], new Date(2027, 0, 1))).toBe(2)
  expect(streak([ago(-1), ago(1)], now)).toBe(2)
})
test('this week starts on Monday', () => {
  const w = week([ago(0), ago(2), ago(4)], now)
  expect(w.map(d => d.label).join('')).toBe('一二三四五六日')
  expect(w.map(d => d.done)).toEqual([false, true, false, true, false, false, false])
  expect(w.findIndex(d => d.today)).toBe(3)
  expect(w[4].future).toBe(true)
  expect(week([], new Date(2026, 11, 27)).findIndex(d => d.today)).toBe(6)
})
