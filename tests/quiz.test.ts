import { expect, test } from 'vitest'
import type { Kana, Question } from '../src/content/types'
import { kanaQuestions, PASS_KANA, PASS_LESSON, score } from '../src/core/quiz'
import raw from '../content/kana.json'

const qs = Array.from({ length: 10 }, (_, i) => ({ id: `q${i}`, answer: 0, choices: ['a', 'b'], targets: ['w1', `w${i}`] }) as unknown as Question)
const answers = (right: number): number[] => qs.map((_, i) => (i < right ? 0 : 1))

test('pass marks', () => {
  expect(score(qs, answers(8)).ratio >= PASS_LESSON).toBe(true)
  expect(score(qs, answers(7)).ratio >= PASS_LESSON).toBe(false)
  expect(PASS_KANA).toBe(0.9)
})
test('wrong targets are unique', () => {
  expect(score(qs, answers(8))).toMatchObject({ wrongIds: ['q8', 'q9'], wrongTargets: ['w1', 'w8', 'w9'] })
})
test('a question whose audio failed does not count', () => {
  const a = answers(10); a[9] = -1
  expect(score(qs, a)).toMatchObject({ ratio: 1, wrongIds: [] })
})
test('kana questions: one right answer, never two choices that sound the same', () => {
  const kana = raw as unknown as Kana[]
  for (let round = 0; round < 20; round++) {
    const out = kanaQuestions(kana, kana)
    expect(out.some(q => q.targets[0] === 'k-3063')).toBe(false)
    for (const q of out) {
      expect(q.choices).toHaveLength(4)
      expect(new Set(q.choices).size).toBe(4)
      const self = kana.find(k => k.id === q.targets[0])!
      expect(q.choices[q.answer]).toBe(q.type === 'kana-see' ? self.romaji : self.char)
      if (q.type === 'kana-hear') {
        const sounds = q.choices.map(c => kana.find(k => k.char === c)!.romaji)
        expect(new Set(sounds).size).toBe(4)
      }
    }
  }
})
