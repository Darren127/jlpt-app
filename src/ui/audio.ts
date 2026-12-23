import type { Kana, Lesson, LevelPack, Question } from '../content/types'

/** 音频内容有变化时版本就变，避免播放旧的缓存 */
declare const __AUDIO_VERSION__: string
export const AUDIO_CACHE = 'audio'
export const audioUrl = (src: string) => `${import.meta.env.BASE_URL}${src}?v=${__AUDIO_VERSION__}`

const ofQuestions = (qs: Question[]) => qs.flatMap(q => (q.audio ? [q.audio] : []))
export function lessonAudio(l: Lesson, p: LevelPack): string[] {
  const ids = new Set([...l.wordIds, ...l.grammarIds])
  return [
    ...p.words.filter(w => ids.has(w.id)).flatMap(w => [w.audio, w.example.audio]),
    ...p.grammar.filter(g => ids.has(g.id)).flatMap(g => g.examples.map(e => e.audio)),
    ...(l.passage.audio ? [l.passage.audio] : []), ...ofQuestions([...l.practice, ...l.test, ...l.passage.questions]),
  ]
}
export const kanaAudio = (ks: Kana[]) => ks.flatMap(k => [k.audio, k.example.audio])

/** 提前存下音频，没有网络也能听。失败不影响学习，下次打开会再试。 */
export async function keepOffline(srcs: string[]): Promise<void> {
  if (!('caches' in globalThis)) return
  try {
    const cache = await caches.open(AUDIO_CACHE)
    const todo: string[] = []
    for (const u of srcs.map(audioUrl)) if (!(await cache.match(u))) todo.push(u)
    const worker = async () => { for (let u = todo.shift(); u; u = todo.shift()) await cache.add(u) }
    await Promise.all([worker(), worker(), worker(), worker()])
  } catch { /* 离线或空间不足 */ }
}
export async function dropOldAudio(): Promise<void> {
  if (!('caches' in globalThis)) return
  try {
    const cache = await caches.open(AUDIO_CACHE)
    for (const r of await cache.keys()) if (new URL(r.url).searchParams.get('v') !== __AUDIO_VERSION__) await cache.delete(r)
  } catch { /* 清理失败没有影响 */ }
}

let current: HTMLAudioElement | null = null
/** 播放一次。返回 false 表示文件放不出来。 */
export async function playOnce(src: string): Promise<boolean> {
  current?.pause()
  const a = (current = new Audio(audioUrl(src)))
  try { await a.play(); return true } catch (e) { return (e as DOMException).name === 'AbortError' }
}
