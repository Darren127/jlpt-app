import { describe, expect, test } from 'vitest'
import { loadKana, loadLevel } from '../src/content/load'
import { answerGame, clash, kanaRound, morae, startGame, wordRound, type GameItem } from '../src/core/game'
import { PIC_GROUPS } from '../src/ui/art/pics'
import { plain } from '../src/core/furigana'

const pack = (await loadLevel('n5'))!, kana = await loadKana()
/** 固定的随机数，结果可以重现 */
const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647 }
const words = (n: number) => pack.lessons.flatMap(l => l.wordIds).slice(0, n).map(id => pack.words.find(w => w.id === id)!)
const seeds = Array.from({ length: 40 }, (_, i) => i + 1)

function checkItem(q: GameItem) {
  if (q.kind === 'match') {
    expect(q.pairs.length).toBeGreaterThanOrEqual(2)
    for (const a of q.pairs) for (const b of q.pairs) if (a !== b) {
      expect(plain(a.ja)).not.toBe(plain(b.ja))
      expect(a.zh).not.toBe(b.zh)
    }
  } else if (q.kind === 'listen') {
    expect(q.choices).toHaveLength(4)
    expect(new Set(q.choices).size).toBe(4)
    expect(q.answer).toBeGreaterThanOrEqual(0)
  } else {
    const left = [...q.tiles]
    for (const a of q.answer) { expect(left).toContain(a); left.splice(left.indexOf(a), 1) }
    expect(q.tiles.slice(0, q.answer.length)).not.toEqual(q.kind === 'order' ? q.answer : null)
    if (q.kind === 'order') { expect(q.answer.length).toBeGreaterThanOrEqual(3); expect(q.tiles.join('')).not.toMatch(/[、。]/) }
  }
}

test('kana split into beats', () => {
  expect(morae('きょう')).toEqual(['きょ', 'う'])
  expect(morae('がっこう')).toEqual(['が', 'っ', 'こ', 'う'])
  expect(morae('コーヒー')).toEqual(['コ', 'ー', 'ヒ', 'ー'])
})
test('meanings that are too close are never offered together', () => {
  expect(clash('借（出去）', '借（进来）')).toBe(true)
  expect(clash('（别人的）父亲；爸爸', '（自己的）父亲')).toBe(true)
  expect(clash('读，看（书）', '看')).toBe(true)
  expect(clash('水', '学生')).toBe(false)
})
describe.each([4, 8, 16, 40, 240])('a round from the first %i words', n => {
  test('has 8 sound questions, with sentences and spelling', () => {
    for (const s of seeds) {
      const learned = words(n)
      const items = wordRound(learned, [], pack.words, learned.slice(-4).map(w => w.id), seeded(s))
      expect(items).toHaveLength(8)
      expect(new Set(items.map(i => i.id)).size).toBe(8)
      items.forEach(checkItem)
      expect(items.some(i => i.kind === 'spell')).toBe(true)
      if (n >= 40) expect(new Set(items.map(i => i.kind))).toEqual(new Set(['match', 'listen', 'spell', 'order']))
    }
  })
})
test('newly learned words come first', () => {
  const learned = words(40), fresh = learned.slice(-4).map(w => w.id)
  for (const s of seeds) {
    const first = wordRound(learned, [], pack.words, fresh, seeded(s)).find(i => i.kind === 'match')!
    if (first.kind === 'match') expect(first.pairs.filter(p => fresh.includes(p.id)).length).toBeGreaterThanOrEqual(2)
  }
})
test('every kana lesson can make a round', () => {
  for (let no = 1; no <= 10; no++) for (const s of seeds) {
    const items = kanaRound(kana.filter(k => k.lesson <= no), seeded(s))
    expect(items).toHaveLength(8)
    items.forEach(checkItem)
    // 字和读音不能混用两套假名
    for (const q of items) if (q.kind === 'match') expect(new Set(q.pairs.map(p => p.zh)).size).toBe(q.pairs.length)
  }
  expect(kanaRound([])).toEqual([])
})
test('a wrong answer comes back at the end until it is right', () => {
  let g = startGame(wordRound(words(16), [], pack.words, [], seeded(3)))
  const first = g.queue[0].id
  g = answerGame(g, false)
  expect(g).toMatchObject({ solved: 0, combo: 0, missed: [first] })
  expect(g.queue.at(-1)!.id).toBe(first)
  for (let i = 0; i < 7; i++) g = answerGame(g, true)
  expect(g).toMatchObject({ solved: 7, combo: 7 })
  expect(g.queue.map(q => q.id)).toEqual([first])
  g = answerGame(answerGame(g, false), true)
  expect(g).toMatchObject({ solved: 8, combo: 1, best: 7, queue: [], missed: [first] })
})
test('a question whose recording does not play is skipped, not wrong', () => {
  const g = answerGame(answerGame(startGame(wordRound(words(16), [], pack.words, [], seeded(3))), true), 'skip')
  expect(g).toMatchObject({ solved: 2, combo: 1, missed: [] })
})
test('picture questions: four different things, never two that look alike', () => {
  const learned = words(120)
  let seen = 0
  for (const s of seeds) for (const q of wordRound(learned, [], pack.words, [], seeded(s), PIC_GROUPS)) {
    checkItem(q)
    if (q.kind !== 'listen' || !q.pics) continue
    seen++
    expect(new Set(q.pics.map(id => PIC_GROUPS[id])).size).toBe(4)
    expect(q.choices).toEqual(q.pics.map(id => pack.words.find(w => w.id === id)!.meaning))
  }
  expect(seen).toBeGreaterThan(seeds.length)
})
test('every picture belongs to a word in the course', () => {
  for (const id of Object.keys(PIC_GROUPS)) expect(pack.words.some(w => w.id === id)).toBe(true)
})
