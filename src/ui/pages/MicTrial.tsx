import { useEffect, useRef, useState } from 'react'
import { stop as stopAudio } from '../audio'
import { Notice } from '../components/Bits'
import { Top } from '../components/Scenery'
import { Icon } from '../components/Icon'
import { Ja } from '../components/Ja'

/* 临时试验页：看手机自带的语音识别能不能用来做口语小测。试完就删，或换成正式功能。 */

interface Rec {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean
  start(): void; stop(): void; abort(): void
  onaudiostart: (() => void) | null; onspeechstart: (() => void) | null; onend: (() => void) | null
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
}
type RecClass = new () => Rec
const recClass = () => { const g = globalThis as { SpeechRecognition?: RecClass; webkitSpeechRecognition?: RecClass }; return g.SpeechRecognition ?? g.webkitSpeechRecognition }

export const LIMIT_MS = 12_000
const RECORD_MS = 4_000
const TASKS = [
  { id: 'a', ja: '{図書館|としょかん}', tip: '照着念。', ok: ['図書館', 'としょかん'] },
  { id: 'b', ja: '{病院|びょういん}', tip: '照着念。', ok: ['病院', 'びょういん'] },
  { id: 'c', ja: 'びよういん', tip: '这次「よ」念成大的，和上一题不同。看它分不分得出来。', ok: ['美容院', 'びよういん'] },
  { id: 'd', ja: '{駅|えき}はどこですか。', tip: '照着念。', ok: ['駅はどこですか', 'えきはどこですか'] },
  { id: 'e', ja: '{名前|なまえ}を{書|か}いてください。', tip: '照着念。', ok: ['名前を書いてください', 'なまえをかいてください'] },
  { id: 'f', ja: '{図書館|としょかん}', tip: '这次同时录音，念完可以听自己的声音。', ok: ['図書館', 'としょかん'], record: true },
]
const WHY: Record<string, string> = {
  'not-allowed': '没有麦克风或语音识别的权限', 'service-not-allowed': '这里不允许用语音识别', 'no-speech': '没有听到声音',
  'audio-capture': '打不开麦克风', network: '连不上识别服务', 'language-not-supported': '不支持日语', aborted: '中断了', timeout: '等了 12 秒，没有回应',
}
interface Result { heard: string[]; error?: string; sound: boolean; ms: number; url?: string; recordError?: string }
const clean = (s: string) => s.replace(/[\s。、？！?!.,]/g, '')

export function MicTrial() {
  const [results, setResults] = useState<Record<string, Result>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState('')
  const live = useRef<{ rec?: Rec; cancel?: () => void }>({})
  const urls = useRef<string[]>([])
  const Class = recClass()
  useEffect(() => () => { live.current.cancel?.(); urls.current.forEach(u => URL.revokeObjectURL(u)) }, [])

  function run(t: (typeof TASKS)[number]) {
    stopAudio()
    setBusy(t.id)
    const began = performance.now()
    const r: Result = { heard: [], sound: false, ms: 0 }
    let done = false, media: MediaRecorder | undefined, stream: MediaStream | undefined
    const finish = async () => {
      if (done) return
      done = true
      clearTimeout(timer)
      r.ms = Math.round(performance.now() - began)
      if (media && media.state !== 'inactive') await new Promise<void>(ok => { media!.addEventListener('stop', () => ok(), { once: true }); media!.stop() })
      stream?.getTracks().forEach(x => x.stop())
      setResults(old => ({ ...old, [t.id]: r }))
      setBusy(null)
    }
    const timer = setTimeout(() => { if (!r.heard.length) r.error = 'timeout'; rec?.abort(); void finish() }, LIMIT_MS)
    let rec: Rec | undefined
    live.current = { cancel: () => { rec?.abort(); void finish() } }
    try {
      if (!Class) throw new Error('没有这个功能')
      rec = new Class() // 每次都新建，iPhone 上重复使用同一个会没有反应
      live.current.rec = rec
      Object.assign(rec, { lang: 'ja-JP', interimResults: true, maxAlternatives: 3, continuous: false })
      rec.onaudiostart = rec.onspeechstart = () => { r.sound = true }
      rec.onresult = e => {
        const last = e.results[e.results.length - 1]
        r.heard = Array.from(last, x => x.transcript)
        if (last.isFinal) rec!.stop()
      }
      rec.onerror = e => { r.error = e.error }
      rec.onend = () => {
        live.current.rec = undefined
        // 识别没有结果就结束时，仍然录满 4 秒，才知道录音能不能用
        const left = t.record && !r.heard.length ? RECORD_MS - (performance.now() - began) : 0
        if (left > 0) setTimeout(() => void finish(), left); else void finish()
      }
      rec.start() // 必须在点按钮的当下马上开始
    } catch (e) { r.error = (e as Error).message; if (!t.record) return void finish() }
    if (t.record) void (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (done) return s.getTracks().forEach(x => x.stop())
        stream = s
        const parts: Blob[] = []
        media = new MediaRecorder(s)
        media.ondataavailable = e => { if (e.data.size) parts.push(e.data) }
        media.onstop = () => { if (parts.length) urls.current.push((r.url = URL.createObjectURL(new Blob(parts, { type: media!.mimeType })))) }
        media.start()
        if (!Class) setTimeout(() => void finish(), RECORD_MS)
      } catch (e) { r.recordError = (e as Error).name; if (r.error) void finish() }
    })()
  }

  const line = (r: Result) => (r.heard.length ? r.heard.join(' / ') : '（没有结果）') + (r.error ? ` [${r.error}]` : '')
  const standalone = globalThis.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  const report = [
    `打开方式：${standalone ? '主屏幕 APP' : '浏览器'}；语音识别：${Class ? '有' : '没有'}`,
    ...TASKS.filter(t => results[t.id]).map(t => { const r = results[t.id]; return `${t.id}. ${line(r)} ${(r.ms / 1000).toFixed(1)}秒 声音:${r.sound ? '有' : '无'}${t.record ? ` 录音:${r.url ? '有' : r.recordError ?? '无'}` : ''}` }),
    navigator.userAgent,
  ].join('\n')

  return <>
    <Top title="发音试验" back={['me', '「我」']} />
    <Notice><p>先看你的手机能不能用。请用平时打开 APP 的方式来试，周围安静一点。</p><p>你的声音可能会发给 Apple 或 Google 来识别。本 APP 不保存录音。</p></Notice>
    {!Class && <Notice kind="warn"><p>这个浏览器没有语音识别。只能试最后一题的录音。</p></Notice>}
    <ol className="list">
      {TASKS.map(t => {
        const r = results[t.id], same = r && r.heard.some(h => t.ok.includes(clean(h)))
        return <li key={t.id} className="stack trial">
          <Ja text={t.ja} /><p className="small muted">{t.tip}</p>
          {busy === t.id
            ? <button className="btn main" onClick={() => { const { rec, cancel } = live.current; if (rec) rec.stop(); else cancel?.() }}>正在听，说完点这里</button>
            : <button className="btn green" disabled={!!busy || (!Class && !t.record)} onClick={() => run(t)}><Icon name="mic" />{r ? '再说一次' : '开始说'}</button>}
          {r && busy !== t.id && <div role="status">
            {r.heard.length ? <p>听到的是：<span lang="ja">{r.heard[0]}</span>　{same ? '一致' : '不一致'}</p> : <p>没有结果：{WHY[r.error ?? ''] ?? r.error ?? '没有听到内容'}</p>}
            {t.record && !r.url && <p>没有录到声音{r.recordError ? `（${r.recordError}）` : ''}。</p>}
          </div>}
          {r?.url && busy !== t.id && <audio controls src={r.url} aria-label="我的录音" />}
        </li>
      })}
    </ol>
    <section className="stack">
      <h2>结果</h2>
      <p>试完后，截图这一段发给 Claude，或点「复制结果」贴过去。</p>
      <p className="card small pre trial-report">{report}</p>
      <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(report); setCopied('已复制。') } catch { setCopied('复制不了，请截图。') } }}>复制结果</button>
      <p role="status" className="small muted">{copied}</p>
    </section>
  </>
}
