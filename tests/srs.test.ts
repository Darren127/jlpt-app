import { expect, test } from 'vitest'
import { dueCards, dueCount, newCard, review } from '../src/core/srs'

const now = new Date(2026, 11, 23, 20, 0)
const day = 86_400_000

test('a new card first comes up the next morning', () => {
  const c = newCard('w1', now)
  expect(dueCards([c], now)).toHaveLength(0)
  expect(dueCards([c], new Date(2026, 11, 24, 6, 0))).toHaveLength(1)
})
test('a forgotten card returns sooner than a remembered one', () => {
  const c = newCard('w1', now), next = new Date(+now + day)
  expect(+review(c, false, next).due).toBeLessThan(+review(c, true, next).due)
  expect(+review(c, false, next).due).toBeGreaterThan(+next)
})
test('at most 60 cards a day, the most likely forgotten first', () => {
  const later = new Date(+now + 40 * day)
  const cards = Array.from({ length: 90 }, (_, i) => review(newCard(`w${i}`, now), i % 2 === 0, new Date(+now + day)))
  const due = dueCards(cards, later)
  expect(due).toHaveLength(60)
  expect(dueCount(cards, later)).toBe(90)
  expect(due.slice(0, 45).every(c => Number(c.id.slice(1)) % 2 === 1)).toBe(true)
})
test('clock moved back: no error, never due in the past', () => {
  const c = review(newCard('w1', now), true, new Date(+now + 5 * day))
  expect(+review(c, true, now).due).toBeGreaterThanOrEqual(+now)
})
test('a card scheduled while the clock was a year ahead is not lost', () => {
  const c = review(newCard('w1', now), true, new Date(+now + 365 * day))
  expect(dueCards([c], now)).toHaveLength(1)
})
test('a card first learned while the clock was a year ahead is not lost', () => {
  expect(dueCards([newCard('w1', new Date(+now + 365 * day))], now)).toHaveLength(1)
})
