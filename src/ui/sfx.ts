/** 音效：琴弦、风铃、太鼓、木鱼，全部当场算出来，不用下载文件，离线也有。 */
let on = true
let ctx: AudioContext | null = null
let out: GainNode | null = null
export const setSound = (v: boolean | undefined) => { on = v !== false }
export const soundOn = () => on

/** 日本民谣常用的五声音阶（D E F# A B），一级一级往上 */
const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99, 880, 987.77, 1174.66, 1318.5, 1479.98]
const strings = new Map<number, AudioBuffer>()

function open(): AudioContext {
  if (ctx) return ctx
  ctx = new AudioContext()
  // 一点点余音，像在木头房子里
  const len = Math.floor(ctx.sampleRate * 1.3), room = ctx.createBuffer(2, len, ctx.sampleRate)
  for (const ch of [0, 1]) { const d = room.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2 }
  const echo = ctx.createConvolver(), wet = ctx.createGain()
  out = ctx.createGain(); out.gain.value = .8
  echo.buffer = room; wet.gain.value = .16
  out.connect(ctx.destination); out.connect(echo).connect(wet).connect(ctx.destination)
  return ctx
}

/** 拨一根弦：噪声在一个周期长的环里转，一圈比一圈柔和 */
function string(c: AudioContext, freq: number): AudioBuffer {
  const old = strings.get(freq)
  if (old) return old
  const sr = c.sampleRate, n = Math.floor(sr * 1.6), N = Math.round(sr / freq), ring = new Float32Array(N), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0)
  let soft = 0, peak = 0
  for (let i = 0; i < N; i++) ring[i] = soft = soft * .42 + (Math.random() * 2 - 1) * .58
  for (let i = 0; i < n; i++) {
    const j = i % N, v = ring[j]
    ring[j] = (v + ring[(j + 1) % N]) * .4985
    d[i] = v * Math.min(1, i / 60) * (1 - i / n) ** .6
    peak = Math.max(peak, Math.abs(d[i]))
  }
  for (let i = 0; i < n; i++) d[i] /= peak || 1
  strings.set(freq, buf)
  return buf
}
const koto = (c: AudioContext, freq: number, at: number, vol = .3) => {
  const s = c.createBufferSource(), g = c.createGain()
  s.buffer = string(c, freq); g.gain.value = vol
  s.connect(g).connect(out!); s.start(c.currentTime + at)
}
/** 一个会慢慢消失的正弦音；to 是滑到的音高 */
const tone = (c: AudioContext, freq: number, at: number, len: number, vol: number, to = freq, type: OscillatorType = 'sine') => {
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + len * .7)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len)
  o.connect(g).connect(out!); o.start(t); o.stop(t + len + .05)
}
/** 风铃 */
const bell = (c: AudioContext, freq: number, at: number, vol = .1) => [[1, 1, 1.6], [2.76, .5, .9], [5.4, .22, .45]].forEach(([k, v, len]) => tone(c, freq * k, at, len, vol * v))
const taiko = (c: AudioContext, at: number, vol = .7) => { tone(c, 150, at, .42, vol, 52); tone(c, 320, at, .06, vol * .3, 120, 'triangle') }
const wood = (c: AudioContext, at: number, freq = 900, vol = .22) => tone(c, freq, at, .09, vol, freq * .72, 'triangle')

const TUNES = {
  /** 答对：连对越多，琴声越高 */
  right: (c, n) => { const i = Math.min(n, SCALE.length - 3); koto(c, SCALE[i], 0, .34); koto(c, SCALE[i + 2], .09, .3) },
  /** 倒下：低低的两声，不刺耳 */
  wrong: c => { wood(c, 0, 320, .3); wood(c, .1, 250, .24); koto(c, 220, .12, .2) },
  /** 站起来 */
  up: c => { koto(c, SCALE[1], 0, .24); koto(c, SCALE[3], .08, .26) },
  pair: (c, n) => koto(c, SCALE[Math.min(3 + n, 10)], 0, .28),
  hop: c => { tone(c, 330, 0, .13, .16, 620); wood(c, .16, 700, .1) },
  combo: c => { SCALE.slice(2, 11).forEach((f, i) => koto(c, f, i * .055, .26)); taiko(c, 0, .5); taiko(c, .5, .8); bell(c, 1760, .52) },
  /** 过关 */
  win: c => { taiko(c, 0, .6); taiko(c, .22, .6); taiko(c, .44, .9); [3, 5, 6, 8, 10].forEach((n, i) => koto(c, SCALE[n], .44 + i * .13, .32)); koto(c, SCALE[5], 1.2, .3); koto(c, SCALE[8], 1.2, .3); koto(c, SCALE[10], 1.2, .3); bell(c, 2093, 1.22, .08) },
  /** 点亮一盏灯 */
  lamp: c => { bell(c, 1568, 0, .12); bell(c, 2349, .16, .09); koto(c, SCALE[5], .1, .2); koto(c, SCALE[8], .24, .22) },
  /** 盖章 */
  stamp: c => { taiko(c, 0, .9); wood(c, .02, 500, .2) },
} satisfies Record<string, (c: AudioContext, n: number) => void>
export type Sfx = keyof typeof TUNES
/** 手机跟着轻轻振一下（iPhone 的浏览器没有这个功能） */
const BUZZ: Partial<Record<Sfx, number | number[]>> = { right: 14, wrong: [28, 50, 28], pair: 10, combo: [20, 40, 20, 40, 60], win: [30, 60, 30, 60, 90], stamp: 45, lamp: 18 }

/** n：连对的题数，决定音高 */
export function sfx(name: Sfx, n = 0): void {
  if (!on) return
  const buzz = BUZZ[name]
  if (buzz) navigator.vibrate?.(buzz)
  if (!('AudioContext' in globalThis)) return
  try {
    const c = open()
    void c.resume()
    TUNES[name](c, n)
  } catch { /* 没有音效不影响使用 */ }
}
