import type { Example, Kana, LevelId, LevelPack, Question } from './types'

/** 内容文件里不写音频路径：路径由编号决定，这里补上。 */
const file = (name: string) => `audio/${name}.mp3`
const ex = (id: string, n: number, e: Omit<Example, 'audio'>): Example => ({ ...e, audio: file(`${id}-ex${n}`) })
const question = (q: Question): Question => (q.script ? { ...q, audio: file(q.id) } : q)

const PACKS: Partial<Record<LevelId, () => Promise<{ default: unknown }>>> = {
  n5: () => import('../../content/n5.json'),
}

export async function loadKana(): Promise<Kana[]> {
  const raw = (await import('../../content/kana.json')).default as unknown as Kana[]
  return raw.map(k => ({ ...k, audio: file(k.id), example: ex(k.id, 1, k.example) }))
}

/** 还没制作的级别返回 null */
export async function loadLevel(level: LevelId): Promise<LevelPack | null> {
  const load = PACKS[level]
  if (!load) return null
  const p = (await load()).default as LevelPack
  return {
    ...p,
    words: p.words.map(w => ({ ...w, audio: file(w.id), example: ex(w.id, 1, w.example) })),
    grammar: p.grammar.map(g => ({ ...g, examples: g.examples.map((e, i) => ex(g.id, i + 1, e)) })),
    lessons: p.lessons.map(l => ({
      ...l,
      practice: l.practice.map(question),
      test: l.test.map(question),
      passage: {
        ...l.passage,
        audio: l.passage.kind === 'listening' ? file(`${l.id}-passage`) : undefined,
        questions: l.passage.questions.map(question),
      },
    })),
  }
}
