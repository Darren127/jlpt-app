import { useEffect, type ReactNode } from 'react'
import './app.css'
import { dropOldAudio, kanaAudio, keepOffline, setSpeed } from './audio'
import { Notice } from './components/Bits'
import { TabBar } from './components/TabBar'
import { useContent, useRoute } from './hooks'
import { InstallGuide } from './InstallGuide'
import { LessonPage, Mock } from './pages/Courses'
import { Game } from './pages/Game'
import { KanaChart, KanaLesson, KanaQuiz, KanaTest } from './pages/KanaPages'
import { Learn, LessonTest } from './pages/Learn'
import { Me, Sources } from './pages/Me'
import { MicTrial } from './pages/MicTrial'
import { Review } from './pages/Review'
import { Album, Practice, Trip } from './pages/Trip'
import { setSound } from './sfx'
import { useStore } from './store'

export function App({ update }: { update?: ReactNode }) {
  const c = useContent()
  const { broken, latest, snap } = useStore()
  setSpeed(snap.settings.speed) // 要在按钮自动播放之前生效，所以不放进 effect
  setSound(snap.settings.sound)
  const [page = 'today', arg = ''] = useRoute()
  useEffect(() => {
    void navigator.storage?.persist?.() // 请浏览器不要自动清掉学习记录
  }, [])
  // 音频更新后旧缓存会清掉，把学过的内容重新存好，离线也能复习
  useEffect(() => {
    if (!c) return
    const learned = new Set(latest().cards.map(x => x.id))
    void dropOldAudio().then(() => keepOffline([
      ...kanaAudio(c.kana.filter(k => learned.has(k.id))),
      ...c.pack.words.filter(w => learned.has(w.id)).flatMap(w => [w.audio, w.example.audio]),
      ...c.pack.grammar.filter(g => learned.has(g.id)).flatMap(g => g.examples.map(e => e.audio)),
    ]))
  }, [c, latest])

  const alert = broken && <div className="page" style={{ minHeight: 0, paddingBottom: 0 }}><Notice kind="bad"><p><strong>记录无法保存</strong></p><p>浏览器不让本 APP 存储，或手机空间已满。现在学的内容关掉后会丢失。请检查空间，或不要使用无痕模式。</p></Notice></div>
  if (!c) return <main className="page"><p className="muted">正在打开…</p></main>

  const full = {
    review: () => <Review c={c} />, learn: () => <Learn key={arg} c={c} id={arg} />, test: () => <LessonTest key={arg} c={c} id={arg} />,
    kana: () => <KanaLesson key={arg} c={c} no={+arg} />, 'kana-quiz': () => <KanaQuiz key={arg} c={c} no={+arg} />, 'kana-test': () => <KanaTest c={c} />,
    game: () => <Game key={arg} c={c} lessonId={arg || undefined} />,
    lesson: () => <LessonPage key={arg} c={c} id={arg} />,
  }[page]
  if (full) return <>{alert}{full()}</>

  const [tab, body] = ({
    album: ['album', <Album c={c} />], practice: ['practice', <Practice c={c} />], 'kana-chart': ['practice', <KanaChart c={c} />], mock: ['practice', <Mock />],
    me: ['me', <Me />], sources: ['me', <Sources />], install: ['me', <InstallGuide />], mic: ['me', <MicTrial />],
  } as Record<string, [string, ReactNode]>)[page] ?? ['today', <Trip key={arg} c={c} no={+arg || undefined} update={update} />]
  return <>{alert}<main className={tab === 'today' ? 'page trip' : 'page'} key={page}>{body}</main><TabBar current={tab} /></>
}
