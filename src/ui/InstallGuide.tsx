import { useState } from 'react'
import { Notice } from './components/Bits'

const standalone = () => globalThis.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** 首页提示：手机上还没加到主屏幕时出现，可以关掉 */
export function InstallHint() {
  const [hide, setHide] = useState(() => {
    try { return sessionStorage.getItem('hint') === 'off' } catch { return false }
  })
  if (hide || standalone() || !globalThis.matchMedia?.('(pointer: coarse)').matches) return null
  return <Notice><p>加到主屏幕，才能像 APP 一样打开。iPhone 上也能避免学习记录被系统清掉。</p>
    <div className="row"><a className="btn grow" href="#/install">看怎么做</a><button className="btn plain grow" onClick={() => { try { sessionStorage.setItem('hint', 'off') } catch { /* 不影响使用 */ } setHide(true) }}>先不用</button></div></Notice>
}

export function InstallGuide() {
  return <>
    <h1>加到主屏幕</h1>
    <Notice kind="warn"><p>iPhone 上，浏览器和主屏幕 APP 的记录是分开的。如果已经学了一些，先导出备份，再到主屏幕的 APP 里恢复。</p></Notice>
    <section className="stack"><h2>iPhone（Safari）</h2><ol className="steps card">
      <li><span>点浏览器的「分享」按钮（方框加向上箭头）</span></li><li><span>往下滑，点「添加到主屏幕」</span></li><li><span>点右上角「添加」</span></li></ol></section>
    <section className="stack"><h2>Android（Chrome）</h2><ol className="steps card">
      <li><span>点右上角的三个点</span></li><li><span>点「添加到主屏幕」或「安装应用」</span></li><li><span>点「安装」</span></li></ol></section>
  </>
}
