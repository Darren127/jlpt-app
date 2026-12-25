import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Example } from '../../content/types'
import { go } from '../hooks'
import { useStore } from '../store'
import { pick, RIGHT, WRONG } from '../../core/voice'
import { AudioButton } from './AudioButton'
import { Icon, type IconName } from './Icon'
import { Gloss, Ja } from './Ja'

/**
 * 底部按钮点一下后画面就换了，第二下会落在新按钮上。所以短时间内的第二下不算。
 * 用事件自带的时间，和手机日期无关。
 */
export const tapGuard = { ms: 300 }
let lastTap = -Infinity
function guard(e: MouseEvent) {
  if (e.timeStamp - lastTap < tapGuard.ms) { e.preventDefault(); e.stopPropagation() } else lastTap = e.timeStamp
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'good' | 'bad' | 'warn'; children: ReactNode }) {
  const icon = { info: 'info', good: 'check', bad: 'alert', warn: 'alert' }[kind] as IconName
  return <div className={`notice ${kind}`} role={kind === 'bad' ? 'alert' : undefined}><Icon name={icon} /><div className="grow stack">{children}</div></div>
}

/** 答完一题，达摩用日语说一句 */
export function Shout({ ok, seed }: { ok: boolean; seed: number }) {
  const l = pick(ok ? RIGHT : WRONG, seed)
  return <p className={ok ? 'shout' : 'shout no'}><Ja inline text={l.ja} furigana="always" /><span className="small">{l.zh}</span></p>
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}>
      <i style={{ width: `${Math.min(100, (100 * value) / max)}%` }} />
    </div>
  )
}

/** 学习时随手切换语速 */
function SpeedButton() {
  const { snap, latest, save } = useStore()
  const slow = snap.settings.speed === 'slow'
  return (
    <button className="btn speed" aria-label={slow ? '语速：慢速，点一下改为正常' : '语速：正常，点一下改为慢速'}
      onClick={() => save({ settings: { ...latest().settings, speed: slow ? 'normal' : 'slow' } })}>{slow ? '慢速' : '正常'}</button>
  )
}

/** 学习、复习、测验共用的全屏框架：顶部可退出并显示进度，底部是主要按钮 */
export function Study({ title, at, of, back = 'today', exit = '退出，进度会保留', foot, scene, children }: { title: string; exit?: string; at?: number; of?: number; back?: string; foot?: ReactNode; /** 顶上的画面 */ scene?: ReactNode; children: ReactNode }) {
  const h = useRef<HTMLHeadingElement>(null)
  useEffect(() => { h.current?.focus({ preventScroll: true }) }, [title])
  return (
    <main className={scene ? 'page study play' : 'page study'}>
      <div className="study-top">
        <button className="btn plain" aria-label={exit} onClick={() => go(back)}><Icon name="cross" /></button>
        <div className="grow stack">
          <h1 ref={h} tabIndex={-1}>{title}</h1>
          {of ? <Progress value={at ?? 0} max={of} label="进度" /> : null}
        </div>
        <SpeedButton />
      </div>
      {scene}
      {children}
      {foot && <div className="study-foot" onClickCapture={guard}>{foot}</div>}
    </main>
  )
}

export function ExampleRow({ e }: { e: Example }) {
  return <div className="example"><Ja text={e.ja} /><AudioButton src={e.audio} label="听例句" /><p>{e.zh}</p><Gloss items={e.gloss} /></div>
}

/** 「这里有问题」：记下来，随备份一起导出 */
export function ReportButton({ itemId }: { itemId: string }) {
  const { save } = useStore()
  const [state, set] = useState<'idle' | 'open' | 'sent'>('idle')
  const [note, setNote] = useState('')
  const id = useId()
  if (state === 'sent') return <p className="small muted" role="status">记下了。导出备份时会一起带上。</p>
  if (state === 'idle') return <button className="btn plain small" onClick={() => set('open')}>这里有问题</button>
  return (
    <form className="stack" onSubmit={e => { e.preventDefault(); save({ reports: [{ itemId, note: note.trim(), at: new Date().toISOString() }] }); set('sent') }}>
      <label htmlFor={id}>哪里不对？可以不填。</label>
      <textarea id={id} value={note} onChange={e => setNote(e.target.value)} />
      <div className="row"><button type="button" className="btn grow" onClick={() => set('idle')}>取消</button><button className="btn main grow">记下来</button></div>
    </form>
  )
}
