import { useRef, useState } from 'react'
import { BLOCKS, type Minutes } from '../../core/today'
import { n5Done, STATIONS, stationOf } from '../../core/trip'
import { exportBackup, parseBackup } from '../../data/backup'
import type { Settings, Snapshot } from '../../data/db'
import { Notice } from '../components/Bits'
import { Daruma } from '../components/Daruma'
import { Icon } from '../components/Icon'
import { Top } from '../components/Scenery'
import type { Content } from '../hooks'
import { currentPlan, usePassed } from '../plan'
import { WISH_MARK } from '../wishes'
import { TYPE_NAME } from '../components/Quiz'
import { Segmented } from '../components/Segmented'
import { useStore } from '../store'

const day = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日` }
const BAD = {
  corrupt: '这个文件已损坏，无法恢复。现在的记录没有改变。',
  'not-ours': '这不是本 APP 的备份文件。现在的记录没有改变。',
  newer: '这份备份来自更新的版本。请先更新 APP 再恢复。现在的记录没有改变。',
}
const MASTERED_DAYS = 21

export function Me({ c }: { c: Content }) {
  const { snap, latest, save, replaceAll } = useStore()
  const { settings } = snap
  const set = (s: Partial<Settings>) => save({ settings: { ...latest().settings, ...s } })
  const days = snap.log.filter(l => l.blocks || l.reviews || l.kana || l.games || l.tests).length
  const mastered = snap.cards.filter(c => c.id.includes('-w') && c.stability >= MASTERED_DAYS).length
  const weakest = snap.stats.filter(s => s.total >= 5 && s.right < s.total).sort((a, b) => a.right / a.total - b.right / b.total)[0]
  const passed = usePassed(), all = n5Done(passed)
  const words = snap.cards.filter(x => x.id.includes('-w')).length, kana = settings.kanaPassed ? c.kana.filter(k => !k.special).length : snap.cards.filter(x => x.id.startsWith('k-')).length
  const together = Math.max(1, Math.round((+new Date(new Date().toDateString()) - +new Date(new Date(settings.firstUseAt).toDateString())) / 86_400_000) + 1)
  return <>
    <Top title="我" station={(stationOf(currentPlan(c, snap).lessonId ?? '') ?? STATIONS[2]).id} />
    <section className="vow"><Daruma mood="smile" done={all} size={104} belly={settings.wish ? WISH_MARK[settings.wish.kind] : '福'} />
      <div className="grow"><h2>和达摩一起的第 <span className="num">{together}</span> 天</h2>
        {settings.wish && <p className="wish-text any">{settings.wish.text}</p>}
        <p className="small muted">{kana + words > 0 ? `一开始你一个字都不认识。现在你认识 ${kana} 个假名${words ? `和 ${words} 个词` : ''}。` : '从今天起，一天认识一点点。'}</p>
        <a className="btn plain small" href="#/wish">{settings.wish ? '改愿望' : '许一个愿'}</a></div></section>
    <ul className="tiles">
      <li><b className="num">{days} 天</b><span className="small muted">学习天数</span></li>
      <li><b className="num">{[...passed].length} 盏</b><span className="small muted">点亮的灯</span></li>
      <li><b className="num">{mastered} 个</b><span className="small muted">记牢的词</span></li>
    </ul>
    <ul className="list">
      <li className="item"><span className="grow">最弱的题型</span><b>{weakest ? `${TYPE_NAME[weakest.type] ?? weakest.type}（对 ${Math.round((100 * weakest.right) / weakest.total)}%）` : '做多一些题后显示'}</b></li>
    </ul>
    <section className="stack">
      <h2>每天学多久</h2>
      <Segmented<Minutes> name="minutes" legend="每天学多久" value={settings.minutes} onChange={minutes => set({ minutes })} options={[[10, '10 分钟'], [15, '15 分钟'], [30, '30 分钟']]} />
      <p className="small muted">每天新学 {BLOCKS[settings.minutes] * 4} 个词。五十音阶段每天一课。</p>
    </section>
    <section className="stack">
      <h2>语速</h2>
      <Segmented name="speed" legend="语速" value={settings.speed ?? 'normal'} onChange={speed => set({ speed })} options={[['normal', '正常'], ['slow', '慢速']]} />
      <p className="small muted">学习时也可以点右上角切换。</p>
    </section>
    <section className="stack">
      <h2>声音</h2>
      <Segmented name="sound" legend="音效、振动和达摩的声音" value={settings.sound === false ? 'off' : 'on'} onChange={v => set({ sound: v === 'on' })} options={[['on', '开'], ['off', '关']]} />
      <p className="small muted">包括音效、振动和达摩说话。不影响课程的录音。</p>
    </section>
    <section className="stack">
      <h2>汉字上的假名</h2>
      <Segmented name="furigana" legend="汉字上的假名" value={settings.furigana} onChange={furigana => set({ furigana })} options={[['auto', '自动'], ['always', '一直显示'], ['tap', '点了才显示']]} />
      <p className="small muted">「自动」：N5 前 25 课显示，之后点一下才显示。</p>
    </section>
    <Backup snap={snap} onSaved={() => set({ lastBackupAt: new Date().toISOString() })} replaceAll={replaceAll} />
    <ul className="list">
      <li><a href="#/mic"><span className="grow">发音试验<br /><span className="small muted">看看手机能不能听懂你说的日语</span></span><Icon name="next" /></a></li>
      <li><a href="#/install"><span className="grow">加到主屏幕</span><Icon name="next" /></a></li>
      <li><a href="#/sources"><span className="grow">内容来源与授权</span><Icon name="next" /></a></li>
    </ul>
  </>
}

function Backup({ snap, onSaved, replaceAll }: { snap: Snapshot; onSaved: () => void; replaceAll: (s: Snapshot) => Promise<void> }) {
  const [msg, setMsg] = useState<{ kind: 'good' | 'bad'; text: string } | null>(null)
  const [found, setFound] = useState<{ data: Snapshot; exportedAt: string } | null>(null)
  const input = useRef<HTMLInputElement>(null)

  async function save() {
    const now = new Date()
    const name = `GambatteJapanese备份-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}.json`
    const file = new File([exportBackup({ ...snap, settings: { ...snap.settings, lastBackupAt: now.toISOString() } }, now)], name, { type: 'application/json' })
    // iPhone 加到主屏幕后不能直接下载，要用分享菜单「存储到文件」
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    try {
      if (ios && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
      else {
        const url = URL.createObjectURL(file)
        const a = Object.assign(document.createElement('a'), { href: url, download: name })
        document.body.append(a); a.click(); a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
      }
      onSaved()
      setMsg({ kind: 'good', text: '备份已导出。请存到电脑或网盘，换手机时用它恢复。' })
    } catch (e) {
      if ((e as DOMException).name !== 'AbortError') setMsg({ kind: 'bad', text: '没有导出成功，请再试一次。' })
    }
  }
  async function pick(f: File | undefined) {
    if (!f) return
    setMsg(null); setFound(null)
    const r = parseBackup(await f.text())
    if (input.current) input.current.value = ''
    if (r.ok) setFound(r)
    else setMsg({ kind: 'bad', text: BAD[r.reason] })
  }
  async function restore() {
    try {
      await replaceAll(found!.data)
      setMsg({ kind: 'good', text: '已恢复。' })
    } catch { setMsg({ kind: 'bad', text: '没有恢复成功。现在的记录没有改变。' }) }
    setFound(null)
  }
  return (
    <section className="stack">
      <h2>备份</h2>
      <p className="small muted">学习记录只存在这台设备里。{snap.settings.lastBackupAt ? `上次备份：${day(snap.settings.lastBackupAt)}。` : '还没有备份过。'}</p>
      {msg && <Notice kind={msg.kind}><p>{msg.text}</p></Notice>}
      {found ? <div className="card stack">
        <p><strong>恢复 {day(found.exportedAt)} 的备份？</strong></p>
        <p>备份里有 {found.data.cards.length} 个学过的内容，现在有 {snap.cards.length} 个。恢复会覆盖现在的记录，不能撤销。</p>
        <div className="row"><button className="btn grow" onClick={() => setFound(null)}>取消</button><button className="btn main grow" onClick={restore}>覆盖并恢复</button></div>
      </div> : <div className="row">
        <button className="btn main grow" onClick={save}>导出备份</button>
        <button className="btn grow" onClick={() => input.current?.click()}>从备份恢复</button>
      </div>}
      <input ref={input} type="file" accept=".json,application/json" aria-label="选择备份文件" hidden onChange={e => void pick(e.target.files?.[0])} />
    </section>
  )
}

export function Sources() {
  return <>
    <Top title="内容来源与授权" back={['me', '「我」']} />
    <section className="stack"><h2>课程内容</h2><p>讲解、例句和题目由 AI 编写，经过词典核对和重读，没有日语老师审核，可能有少量错误。看到不对的地方，可以点「这里有问题」。</p><p>JLPT 官方不公布词汇和语法清单，级别参考通行的整理。题目是仿照题型的原创题，不是真题。</p></section>
    <section className="stack"><h2>词典核对</h2><p>单词的写法和读音用 <a href="https://www.edrdg.org/jmdict/j_jmdict.html">JMdict</a> 核对。JMdict 属于 Electronic Dictionary Research and Development Group，按 CC BY-SA 4.0 授权使用。</p></section>
    <section className="stack"><h2>笔顺</h2><p>笔顺数据来自 <a href="https://kanjivg.tagaini.net">KanjiVG</a>，© Ulrich Apel，按 CC BY-SA 3.0 授权使用。</p></section>
    <section className="stack"><h2>字体</h2><p>中文为 <a href="https://github.com/lxgw/LxgwWenKai">霞鹜文楷</a>，© 2021–2026 LXGW；日文为 <a href="https://github.com/fontworks-fonts/Klee">Klee One</a>，© 2020 The Klee Project Authors；毛笔字为 <a href="https://github.com/Kinutafontfactory/Yuji">Yuji Boku</a>，© 2021 The Yuji Project Authors；数字为 <a href="https://github.com/googlefonts/zen-marugothic">Zen Maru Gothic</a>，© 2021 The Zen Maru Gothic Project Authors。都按 SIL Open Font License 1.1 授权使用，只保留了用得到的字。</p></section>
    <section className="stack"><h2>语音</h2><p>用 Open JTalk（Modified BSD License）合成。主要声音为 HTS voice <a href="https://github.com/icn-lab/htsvoice-tohoku-f01">tohoku-f01</a>，© 2015 Intelligent Communication Network (Ito-Nose) Laboratory, Tohoku University，按 CC BY 4.0 授权使用。对话的另一个声音为 HTS Voice “Mei”，© MMDAgent Project Team, Nagoya Institute of Technology，按 CC BY 3.0 授权使用。这些是合成语音，不是真人录音。</p></section>
  </>
}
