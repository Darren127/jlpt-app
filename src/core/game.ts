import type { Example, Gloss, Grammar, JaText, Kana, Word } from '../content/types'
import { shuffle } from './quiz'

export interface Pair { id: string; ja: JaText; zh: string; audio: string }
/** 闯关的一题。每题都用学过的内容自动生成。 */
export type GameItem =
  | { kind: 'match'; id: string; pairs: Pair[] }
  /** script：选项是假名，不是中文 */
  | { kind: 'listen'; id: string; audio: string; choices: string[]; answer: number; script?: true; /** 有这一项就用图画当选项，内容是单词编号 */ pics?: string[]; ja: JaText; zh: string }
  /** spell：拼假名；order：把词排成句子 */
  | { kind: 'spell' | 'order'; id: string; audio: string; answer: JaText[]; tiles: JaText[]; ja: JaText; zh: string; gloss?: Gloss }

type Rnd = () => number
export const ROUND = 8
export const CHEER = 5

/* ---- 出题 ---- */

const core = (zh: string) => zh.replace(/（[^）]*）/g, '').split(/[；，、]/).map(s => s.trim()).filter(Boolean)
/** 意思太接近，例如「借（出去）」和「借（进来）」，不能放在一起选 */
export const clash = (a: string, b: string) => core(a).some(x => core(b).some(y => x.includes(y) || y.includes(x)))

/** 拆成一拍一拍：きょう → きょ・う */
export const morae = (kana: string): string[] => kana.match(/[ぁ-ヴー][ゃゅょァィゥェォャュョヮ]?/g) ?? []
/** 听起来和别的假名一样，当干扰项会让人答对了也算错 */
const SAME_SOUND = new Set([...'をおえぢづはへわヲオエヂヅハヘワ'])
const KANA_ONLY = /^[ぁ-ヴー]+$/

const wordJa = (w: Word): JaText => (w.surface === w.reading ? w.surface : `{${w.surface}|${w.reading}}`)

/** 轮流取用：用过的排到最后，题目够多时就不重复 */
function dealer<T>(rows: T[]) {
  const line = [...rows]
  return (ok: (x: T) => boolean = () => true): T | undefined => {
    const i = line.findIndex(ok)
    if (i < 0) return undefined
    const [x] = line.splice(i, 1)
    line.push(x)
    return x
  }
}

function matchItem(id: string, next: ReturnType<typeof dealer<Pair>>): GameItem | null {
  const pairs: Pair[] = []
  while (pairs.length < 4) {
    const p = next(x => !pairs.some(y => y.id === x.id || y.ja === x.ja || clash(x.zh, y.zh)))
    if (!p) break
    pairs.push(p)
  }
  return pairs.length >= 2 ? { kind: 'match', id, pairs } : null
}

function spellItem(id: string, kana: string, audio: string, ja: JaText, zh: string, bank: string[], rnd: Rnd): GameItem {
  const answer = morae(kana)
  const kata = /[ァ-ヴ]/.test(kana)
  const extra = shuffle([...new Set(bank)].filter(m => !answer.includes(m) && !SAME_SOUND.has(m) && /[ァ-ヴ]/.test(m) === kata), rnd).slice(0, 3)
  return { kind: 'spell', id, audio, answer, tiles: shuffle([...answer, ...extra], rnd), ja, zh }
}
const spellable = (kana: string) => KANA_ONLY.test(kana) && morae(kana).length >= 2 && morae(kana).length <= 7

type Make = (id: string) => GameItem | null
/** 按顺序出满一局；某种题出不了就换后面的题型 */
function fill(plan: Make[], spare: Make[]): GameItem[] {
  const out: GameItem[] = []
  for (let n = 0; n < ROUND; n++) {
    for (const make of [plan[n % plan.length], ...spare]) {
      const item = make(`q${n}`)
      if (item) { out.push(item); break }
    }
  }
  return out
}

/**
 * 用学过的词出一局。
 * fresh：刚学的词先出（学完一小段时）；否则从全部学过的词里随机抽。
 * pics：有图画的词和它的组，同一组画得像，不一起当选项。
 */
export function wordRound(learned: Word[], grammar: Grammar[], all: Word[], fresh: string[] = [], rnd: Rnd = Math.random, pics: Record<string, string> = {}): GameItem[] {
  if (learned.length < 2) return []
  const first = (id: string) => (fresh.includes(id) ? 0 : 1)
  const words = shuffle(learned, rnd).sort((a, b) => first(a.id) - first(b.id))
  const pairs = dealer(words.map((w): Pair => ({ id: w.id, ja: wordJa(w), zh: w.meaning, audio: w.audio })))
  const hear = dealer(words), spell = dealer(words.slice().reverse().sort((a, b) => first(a.id) - first(b.id)))
  const lines: Example[] = [
    ...words.map(w => w.example),
    ...shuffle(grammar.flatMap(g => g.examples), rnd),
  ].filter(e => (e.parts?.length ?? 0) >= 3)
  const line = dealer(fresh.length ? lines : shuffle(lines, rnd))
  const bank = learned.flatMap(w => morae(w.reading))

  const match: Make = id => matchItem(id, pairs)
  const listen: Make = id => {
    const w = hear()!
    const others: Word[] = []
    for (const o of [...shuffle(learned, rnd), ...shuffle(all, rnd)]) {
      if (others.length === 3) break
      if (o.reading !== w.reading && ![w, ...others].some(x => clash(x.meaning, o.meaning))) others.push(o)
    }
    const choices = shuffle([w, ...others], rnd)
    return { kind: 'listen', id, audio: w.audio, choices: choices.map(c => c.meaning), answer: choices.indexOf(w), ja: wordJa(w), zh: w.meaning }
  }
  /** 点图：选项是图画 */
  const pick: Make = id => {
    const w = hear(x => x.id in pics)
    if (!w) return null
    const others: Word[] = []
    for (const o of [...shuffle(learned, rnd), ...shuffle(all, rnd)]) {
      if (others.length === 3) break
      if (o.id in pics && ![w, ...others].some(x => pics[x.id] === pics[o.id] || clash(x.meaning, o.meaning))) others.push(o)
    }
    if (others.length < 3) return null
    const choices = shuffle([w, ...others], rnd)
    return { kind: 'listen', id, audio: w.audio, choices: choices.map(c => c.meaning), answer: choices.indexOf(w), pics: choices.map(c => c.id), ja: wordJa(w), zh: w.meaning }
  }
  const spelling: Make = id => {
    const w = spell(x => spellable(x.reading))
    return w ? spellItem(id, w.reading, w.audio, wordJa(w), w.meaning, bank, rnd) : null
  }
  const order: Make = id => {
    const e = line()
    if (!e) return null
    // 标点会泄露哪一块在最后，所以去掉
    const answer = e.parts!.map(p => p.replace(/[、。]$/, ''))
    let tiles = shuffle(answer, rnd)
    if (tiles.join() === answer.join()) tiles = [...answer.slice(1), answer[0]]
    return { kind: 'order', id, audio: e.audio, answer, tiles, ja: e.ja, zh: e.zh, gloss: e.gloss }
  }
  const picture: Make = id => pick(id) ?? listen(id)
  return fill([picture, match, spelling, order, picture, match, listen, order], [spelling, listen])
}

/** 五十音阶段用学过的假名出一局 */
export function kanaRound(learned: Kana[], rnd: Rnd = Math.random): GameItem[] {
  const usable = shuffle(learned.filter(k => !k.special), rnd)
  if (usable.length < 4) return []
  const next = dealer(usable)
  const chars = new Set(learned.map(k => k.char))
  const known = (kana: string) => morae(kana).every(m => chars.has(m) || [...m].every(c => chars.has(c)))
  const bank = usable.map(k => k.char)

  const match: Make = id => {
    const pairs: Kana[] = []
    while (pairs.length < 4) {
      const k = next(x => !pairs.some(y => y.romaji === x.romaji))
      if (!k) break
      pairs.push(k)
    }
    return { kind: 'match', id, pairs: pairs.map(k => ({ id: k.id, ja: k.char, zh: k.romaji, audio: k.audio })) }
  }
  const listen: Make = id => {
    const k = next()!
    const others: Kana[] = []
    for (const o of shuffle(usable, rnd)) {
      if (others.length === 3) break
      if (o.script === k.script && ![k, ...others].some(x => x.romaji === o.romaji)) others.push(o)
    }
    const choices = shuffle([k, ...others], rnd)
    return { kind: 'listen', id, audio: k.audio, choices: choices.map(c => c.char), answer: choices.indexOf(k), script: true, ja: k.char, zh: k.romaji }
  }
  const spell = dealer(usable.filter(k => spellable(k.example.ja) && known(k.example.ja)))
  const spelling: Make = id => {
    const k = spell()
    return k ? spellItem(id, k.example.ja, k.example.audio, k.example.ja, k.example.zh, bank, rnd) : null
  }
  return fill([match, listen, spelling], [listen])
}

/* ---- 进行 ---- */

export interface Game {
  queue: GameItem[]; total: number; solved: number; turn: number
  combo: number; best: number
  /** 答错过的题 */
  missed: string[]
}
export const startGame = (items: GameItem[]): Game => ({ queue: items, total: items.length, solved: 0, turn: 0, combo: 0, best: 0, missed: [] })

/** 答对就过；答错排到最后，直到答对；'skip' 是录音放不出来，不算错 */
export function answerGame(g: Game, result: boolean | 'skip'): Game {
  const [item, ...rest] = g.queue
  if (!item) return g
  const turn = g.turn + 1
  if (result === false) return { ...g, turn, queue: [...rest, item], combo: 0, missed: [...new Set([...g.missed, item.id])] }
  const combo = result === true ? g.combo + 1 : g.combo
  return { ...g, turn, queue: rest, solved: g.solved + 1, combo, best: Math.max(g.best, combo) }
}
