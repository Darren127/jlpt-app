import type { JaText } from '../content/types'

export interface Segment { text: string; ruby?: string; mark?: true }

export function parseFurigana(t: JaText): Segment[] {
  const out: Segment[] = []
  const re = /\{([^{}|_]+)\|([^{}|_]+)\}|_([^{}|_]+)_|([^{}|_]+)/gy
  while (re.lastIndex < t.length) {
    const at = re.lastIndex
    const m = re.exec(t)
    if (!m) throw new Error(`注音格式错误（第 ${at + 1} 个字）：${t}`)
    if (m[1]) out.push({ text: m[1], ruby: m[2] })
    else if (m[3]) out.push({ text: m[3], mark: true })
    else out.push({ text: m[4] })
  }
  return out
}

export const plain = (t: JaText): string => parseFurigana(t).map(s => s.text).join('')
