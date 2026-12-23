import { Notice } from './components/Bits'

/** 只放在首页，学习中途不会打断，也不会自动刷新 */
export function UpdatePrompt({ ready, onUpdate }: { ready: boolean; onUpdate: () => void }) {
  if (!ready) return null
  return <Notice><p><strong>有新版本</strong></p><p>更新只要几秒，学习记录会保留。</p><button className="btn" onClick={onUpdate}>现在更新</button></Notice>
}
