import { expect, test } from 'vitest'
import { newCard } from '../src/core/srs'
import { dayKey, planToday, type LessonState, type PlanInput } from '../src/core/today'

const now = new Date(2026, 11, 23, 9, 0)
const old = new Date(2026, 11, 1)
const cards = (n: number) => Array.from({ length: n }, (_, i) => newCard(`w${i}`, old))
const state = (lessonId: string, blocksDone: LessonState['blocksDone'], passed = false): LessonState => ({ lessonId, blocksDone, passed, bestScore: null })
const plan = (over: Partial<PlanInput> = {}) => planToday({
  cards: [], lessonIds: ['l1', 'l2'], kanaPassed: true, states: [], log: [], minutes: 15, now, ...over })

test('60 due keeps new lessons, 61 pauses them', () => {
  expect(plan({ cards: cards(60) })).toMatchObject({ paused: null, blocks: 2 })
  expect(plan({ cards: cards(61) })).toMatchObject({ paused: 'backlog', blocks: 0 })
})
test('still paused after clearing part of a backlog the same day', () => {
  const p = plan({ cards: cards(30), log: [{ date: dayKey(now), blocks: 0, reviews: 60 }] })
  expect(p).toMatchObject({ paused: 'backlog', blocks: 0, reviewIds: [] })
})
test('minutes decide the number of blocks', () => {
  expect([10, 15, 30].map(m => plan({ minutes: m as 10 }).blocks)).toEqual([1, 2, 4])
})
test('nothing new once today is done', () => {
  expect(plan({ log: [{ date: dayKey(now), blocks: 2, reviews: 0 }], states: [state('l1', 2)] }).blocks).toBe(0)
})
test('does not run into the next, still locked lesson', () => {
  expect(plan({ states: [state('l1', 3)] })).toMatchObject({ lessonId: 'l1', blocks: 1 })
})
test('a finished lesson waits for its test', () => {
  expect(plan({ states: [state('l1', 4)] })).toMatchObject({ lessonId: 'l1', blocks: 0, testPending: true })
  expect(plan({ states: [state('l1', 4, true)] })).toMatchObject({ lessonId: 'l2', blocks: 2, testPending: false })
})
test('all lessons done', () => {
  expect(plan({ states: [state('l1', 4, true), state('l2', 4, true)] }).lessonId).toBeNull()
})
test('kana comes first, one lesson a day, then its final test', () => {
  expect(plan({ kanaPassed: false })).toMatchObject({ lessonId: 'kana-1', blocks: 4 })
  expect(plan({ kanaPassed: false, states: [state('kana-1', 4, true)], log: [{ date: dayKey(now), blocks: 0, reviews: 0, kana: 1 }] })).toMatchObject({ lessonId: 'kana-2', blocks: 0 })
  const all = Array.from({ length: 10 }, (_, i) => state(`kana-${i + 1}`, 4, true))
  expect(plan({ kanaPassed: false, states: all })).toMatchObject({ lessonId: 'kana-test', testPending: true })
})
test('clock or time zone moved back a day does not hand out new words twice', () => {
  expect(plan({ log: [{ date: '2026-12-24', blocks: 2, reviews: 0 }] }).blocks).toBe(0)
})
test('a log from a badly wrong clock does not block learning', () => {
  expect(plan({ log: [{ date: '2027-12-24', blocks: 2, reviews: 0 }] }).blocks).toBe(2)
})
test('kana studied today does not use up the N5 words of the day', () => {
  expect(plan({ log: [{ date: dayKey(now), blocks: 0, reviews: 0, kana: 1 }] }).blocks).toBe(2)
})
