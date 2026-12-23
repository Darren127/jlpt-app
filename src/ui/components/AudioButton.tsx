import { useEffect, useState } from 'react'
import { start, stop } from '../audio'
import { Icon } from './Icon'

interface Props { src: string; label: string; auto?: boolean; big?: boolean; onFail?: () => void }

export function AudioButton({ src, label, auto, big, onFail }: Props) {
  const [failed, setFailed] = useState(false)

  async function play(quiet = false) {
    try {
      await start(src)
      setFailed(false)
    } catch (e) {
      const name = (e as DOMException).name
      // AbortError：很快又按了一次；NotAllowedError：浏览器不让自动播放。都不是文件坏了。
      if (name === 'AbortError' || (quiet && name === 'NotAllowedError')) return
      setFailed(true)
      onFail?.()
    }
  }
  useEffect(() => {
    setFailed(false)
    if (auto) void play(true)
    return stop
  }, [src]) // eslint-disable-line

  const text = failed ? '播放失败，重试' : label
  return (
    <button type="button" className={big ? 'btn green' : 'btn sound'} aria-label={text} onClick={() => play()}>
      <Icon name={failed ? 'retry' : 'sound'} />{(big || failed) && <span>{failed ? '重试' : label}</span>}
    </button>
  )
}
