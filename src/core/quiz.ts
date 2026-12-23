import type { Kana, Question } from '../content/types'

export const PASS_LESSON = 0.8
export const PASS_KANA = 0.9
/** 音频放不出来而跳过的题 */
export const SKIPPED = -1

export function score(qs: Question[], answers: number[]) {
  const counted = qs.map((q, i) => ({ q, a: answers[i] })).filter(x => x.a !== SKIPPED)
  const wrong = counted.filter(x => x.a !== x.q.answer).map(x => x.q)
  return {
    ratio: counted.length ? (counted.length - wrong.length) / counted.length : 1,
    wrongIds: wrong.map(q => q.id),
    wrongTargets: [...new Set(wrong.flatMap(q => q.targets))],
  }
}

export function shuffle<T>(xs: T[], rnd = Math.random): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 每个假名出一题，「看字选音」和「听音选字」交替。发音相同的假名不会同时成为选项。 */
export function kanaQuestions(items: Kana[], pool: Kana[], rnd = Math.random): Question[] {
  return shuffle(items.filter(k => !k.special), rnd).map((k, n) => {
    const see = n % 2 === 0
    const sounds = new Set([k.romaji])
    const others: Kana[] = []
    for (const o of shuffle(pool.filter(o => !o.special && o.script === k.script), rnd)) {
      if (others.length === 3) break
      if (!sounds.has(o.romaji)) { sounds.add(o.romaji); others.push(o) }
    }
    const choices = shuffle([k, ...others], rnd)
    return {
      id: `${see ? 'see' : 'hear'}-${k.id}`, section: 'vocab', type: see ? 'kana-see' : 'kana-hear',
      prompt: see ? k.char : '', audio: see ? undefined : k.audio,
      choices: choices.map(c => (see ? c.romaji : c.char)), answer: choices.indexOf(k),
      explain: `「${k.char}」读 ${k.romaji}，例如 ${k.example.ja}（${k.example.zh}）。`, targets: [k.id],
    }
  })
}
