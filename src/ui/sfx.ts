/** 音效：用浏览器自带的合成器现做，不用下载文件，离线也有。 */
let on = true
let ctx: AudioContext | null = null
export const setSound = (v: boolean | undefined) => { on = v !== false }

type Note = [freq: number, at: number, len: number, type?: OscillatorType, vol?: number]
const TUNES = {
  /** 答对：木琴两声往上 */
  right: [[784, 0, .12, 'triangle'], [1175, .09, .22, 'triangle']],
  /** 倒下：低低的一声，不刺耳 */
  wrong: [[196, 0, .16, 'sine', .3], [147, .12, .24, 'sine', .3]],
  pair: [[988, 0, .1, 'triangle', .14]],
  combo: [[523, 0, .12, 'triangle'], [659, .09, .12, 'triangle'], [784, .18, .12, 'triangle'], [1047, .27, .4, 'triangle']],
  win: [[523, 0, .15, 'triangle'], [523, .15, .1, 'triangle'], [784, .26, .18, 'triangle'], [880, .45, .16, 'triangle'], [1047, .62, .6, 'triangle'], [110, 0, .2, 'sine', .35], [110, .45, .2, 'sine', .35], [131, .62, .4, 'sine', .35]],
} satisfies Record<string, Note[]>

export function sfx(name: keyof typeof TUNES): void {
  if (!on || !('AudioContext' in globalThis)) return
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    for (const [freq, at, len, type = 'sine', vol = .2] of TUNES[name] as Note[]) {
      const t = ctx.currentTime + at, osc = ctx.createOscillator(), gain = ctx.createGain()
      osc.type = type
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(vol, t + .01)
      gain.gain.exponentialRampToValueAtTime(.001, t + len)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t); osc.stop(t + len + .02)
    }
  } catch { /* 没有音效不影响使用 */ }
}
