import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Question } from '../../content/types'
import { score, SKIPPED } from '../../core/quiz'
import { review } from '../../core/srs'
import type { Patch, Session } from '../../data/db'
import { addToday } from '../hooks'
import { useStore } from '../store'
import { AudioButton } from './AudioButton'
import { ReportButton, Shout, Study } from './Bits'
import { Squares } from './Hana'
import { Victory } from './Scenes'
import { stationOf } from '../../core/trip'
import { sfx } from '../sfx'
import { Daruma } from './Daruma'
import { Icon } from './Icon'
import { Gloss, Ja, Mixed } from './Ja'

export const TYPE_NAME: Record<string, string> = {
  reading: '汉字读音', orth: '汉字书写', context: '选词填空', para: '近义替换', form: '选择语法', order: '排列句子',
  short: '短文阅读', response: '即时应答', point: '听力重点理解', 'kana-see': '看字选音', 'kana-hear': '听音选字',
}
const ASK: Record<string, string> = {
  reading: '划线的词怎么读？', orth: '划线的词怎么写？', context: '＿ 里应该填哪个？', para: '哪一句意思最接近？',
  form: '＿ 里应该填哪个？', order: '排成正确的句子，★ 的位置是哪个？', short: '根据文章回答。',
  response: '听一句话，选出最合适的回答。', point: '根据对话回答。', 'kana-see': '这个假名怎么读？', 'kana-hear': '听到的是哪个？',
}

interface Props {
  sessionKey: string
  title: string
  questions: Question[]
  /** 通过后写在红花中间的字 */
  stamp?: string
  /** 正式测验是哪一课的：通过时点亮那盏灯 */
  lessonId?: string
  /** 及格线；0 表示只练习，做完就算过 */
  pass: number
  /** 不及格时：只重做错题，或整份重来 */
  retry?: 'wrong' | 'fresh'
  /** 题目随机生成时，要把题目也存下来 */
  keepQuestions?: boolean
  /** 题目上方的文章或对话。对话放不出来时调用 onFail，就能跳过题目。 */
  header?: (onFail: () => void) => ReactNode
  after?: ReactNode
  /** 通过时显示的收获 */
  reward?: ReactNode
  /** 通过时要一起写入的内容 */
  onPass: (ratio: number) => Patch
  onFail?: (ratio: number) => Patch
  onDone: () => void
  onRestart?: () => void
  doneLabel: string
}

export function Quiz(p: Props) {
  const { save, latest } = useStore()
  const [start] = useState<Session>(() => {
    const s = latest().sessions.find(x => x.key === p.sessionKey)
    const known = new Map((s?.questions ?? p.questions).map(q => [q.id, q]))
    // 内容更新后旧题可能不在了，那就重新开始
    return s && s.questionIds.length && s.questionIds.every(id => known.has(id)) ? s
      : { key: p.sessionKey, index: 0, answers: [], questionIds: p.questions.map(q => q.id), updatedAt: '' }
  })
  const [pool] = useState(() => new Map((latest().sessions.find(x => x.key === p.sessionKey)?.questions ?? p.questions).map(q => [q.id, q])))
  const [ids, setIds] = useState(start.questionIds)
  const [round, setRound] = useState(start.index)
  const [answers, setAnswers] = useState(start.answers)
  const [picked, setPicked] = useState<number | null>(null)
  const [audioFailed, setAudioFailed] = useState(false)
  const [headerFailed, setHeaderFailed] = useState(false)
  const [result, setResult] = useState<{ right: number; total: number; wrong: string[]; passed: boolean } | null>(null)
  const busy = useRef(false)
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (picked !== null) next.current?.focus() }, [picked])

  const qs = ids.map(id => pool.get(id)!)
  const session = (questionIds: string[], ans: number[], r: number): Session =>
    ({ key: p.sessionKey, index: r, answers: ans, questionIds, updatedAt: new Date().toISOString(), ...(p.keepQuestions && { questions: [...pool.values()] }) })

  function finish(all: number[]) {
    const now = new Date()
    const r = score(qs, all)
    const passed = round === 0 ? r.ratio >= p.pass : r.wrongIds.length === 0
    const s = latest()
    const stats = new Map(s.stats.map(x => [x.type, { ...x }]))
    if (round === 0) qs.forEach((q, i) => {
      if (all[i] === SKIPPED) return
      const t = stats.get(q.type) ?? { type: q.type, right: 0, total: 0 }
      stats.set(q.type, { ...t, total: t.total + 1, right: t.right + (all[i] === q.answer ? 1 : 0) })
    })
    const cards = s.cards.filter(c => r.wrongTargets.includes(c.id)).map(c => review(c, false, now))
    const extra = passed ? p.onPass(r.ratio) : p.onFail?.(r.ratio) ?? {}
    const again = !passed && p.retry !== 'fresh'
    save({
      ...extra, ...(p.pass > 0 && round === 0 && { log: [addToday(s.log, { tests: 1 }, now)] }), stats: [...stats.values()], cards: [...cards, ...(extra.cards ?? [])],
      ...(again ? { sessions: [session(r.wrongIds, [], round + 1)] } : { dropSessions: [...(extra.dropSessions ?? []), p.sessionKey] }),
    })
    setResult({ right: qs.length - r.wrongIds.length - all.filter(a => a === SKIPPED).length, total: all.filter(a => a !== SKIPPED).length, wrong: r.wrongIds, passed })
  }

  function advance(all: number[]) {
    busy.current = false
    setPicked(null); setAudioFailed(false); setAnswers(all)
    if (all.length === qs.length) finish(all)
  }
  function choose(i: number) {
    if (busy.current) return // 连点只算一次
    busy.current = true
    setPicked(i)
    sfx(i === qs[answers.length].answer ? 'right' : 'wrong', answers.filter((a, j) => a === qs[j].answer).length)
    save({ sessions: [session(ids, [...answers, i], round)] })
  }
  function skip() {
    if (busy.current) return
    const all = [...answers, SKIPPED]
    save({ sessions: [session(ids, all, round)] })
    advance(all)
  }

  // 最后一题刚答完就退出过：直接结算
  const settled = useRef(false)
  useEffect(() => {
    if (!settled.current && !result && qs.length > 0 && answers.length >= qs.length) { settled.current = true; finish(answers) }
  }, []) // eslint-disable-line

  if (result) {
    const redo = () => {
      if (p.retry === 'fresh') { p.onRestart?.(); return }
      setIds(result.wrong); setRound(round + 1); setAnswers([]); setResult(null)
    }
    const won = p.pass > 0 && result.passed
    return (
      <Study title={p.title} scene={won && <Victory station={stationOf(p.lessonId ?? '')?.id ?? 'hiragana'} lamp={+(p.lessonId?.match(/\d+$/)?.[0] ?? 1)} stamp={p.stamp ?? '合'} />} foot={result.passed
        ? <button className="btn main" onClick={p.onDone}>{p.doneLabel}</button>
        : <button className="btn main" onClick={redo}>{p.retry === 'fresh' ? '换一批题再考' : `重做错的 ${result.wrong.length} 题`}</button>}>
        {won ? <div className="passed"><p lang="ja" className="praise">よくできました</p><p>通过了。</p></div>
          : <div className="passed rest"><Daruma mood={p.pass > 0 ? 'cheer' : 'smile'} size={132} />{p.pass > 0 && <p lang="ja" className="shout no">ドンマイ！</p>}</div>}
        <h2 className="center">答对 {result.right} 题，共 {result.total} 题</h2>
        {won && p.reward}
        {p.pass > 0 && !result.passed && (
          <p className="center muted">{p.retry === 'fresh' ? `这 ${result.right} 题已经是你的了。要答对 ${Math.round(p.pass * 100)}% 才通过，换一批题再来。` : `这 ${result.right} 题已经是你的了。只要把错的题重做一遍，全部答对就通过。`}</p>)}
        {result.wrong.length > 0 && <section className="stack">
          <h3>答错的题</h3>
          {result.wrong.map(id => {
            const q = pool.get(id)!
            return <div className="card stack" key={id}>
              {q.prompt && q.type !== 'response' && <Ja text={q.prompt} />}{q.script && <Ja text={q.script} />}
              <p>答案：<Ja inline text={q.choices[q.answer]} /></p><p className="muted"><Mixed text={q.explain} /></p>
            </div>
          })}
        </section>}
        {p.after}
      </Study>
    )
  }

  const n = answers.length
  const q = qs[n]
  if (!q) return null
  const right = picked === q.answer
  const short = q.choices.every(c => c.replace(/\|[^}]*/g, '').length <= 8)
  return (
    <Study title={p.title} at={n} of={qs.length}
      foot={picked !== null && <button ref={next} className="btn main" onClick={() => advance([...answers, picked])}>{n + 1 === qs.length ? '看结果' : '下一题'}</button>}>
      {p.header?.(() => setHeaderFailed(true))}
      <div className="stack" key={q.id + round}>
        <p className="small muted num">第 {n + 1} 题，共 {qs.length} 题</p>
        <h2>{ASK[q.type]}</h2>
        {q.type === 'kana-see' ? <Squares text={q.prompt} />
          : q.type !== 'response' && q.prompt && <Ja text={q.prompt} />}
        <Gloss items={q.gloss} />
        {q.audio && <AudioButton src={q.audio} label="播放录音" big auto onFail={() => setAudioFailed(true)} />}
        {(audioFailed || headerFailed) && picked === null && <button className="btn" onClick={skip}>跳过这题，不计分</button>}
        <div className={short ? 'choices short' : 'choices'}>
          {q.choices.map((c, i) => {
            const mark = picked === null ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : ''
            return <button key={i} className={`choice ${mark}`} disabled={picked !== null} aria-label={`选项 ${i + 1}：${c.replace(/\{([^|]+)\|[^}]+\}/g, '$1')}${mark === 'right' ? '，正确答案' : mark === 'wrong' ? '，答错了' : ''}`} onClick={() => choose(i)}>
              <span className="n num">{i + 1}</span><Ja inline text={c} />{mark && <Icon name={mark === 'right' ? 'check' : 'cross'} />}
            </button>
          })}
        </div>
        {picked !== null && <div role="status" className={`answer-box ${right ? 'good' : 'bad'}`}>
          <Daruma mood={right ? 'smile' : 'cheer'} size={60} wear="headband" />
          <div className="grow stack"><div className="row"><strong className="grow">{right ? '答对了' : '答错了'}</strong><Shout ok={right} seed={n} /></div>
            {q.script && <Ja text={q.script} />}
            <p><Mixed text={q.explain} /></p>
            <ReportButton itemId={q.id} /></div>
        </div>}
      </div>
    </Study>
  )
}
