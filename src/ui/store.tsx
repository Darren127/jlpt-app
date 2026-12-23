import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { emptySnapshot, LISTS, openStore, type Patch, type Snapshot, type Store } from '../data/db'

const KEY = { cards: 'id', lessons: 'lessonId', log: 'date', sessions: 'key', reports: 'at', stats: 'type' } as const

export function merge(s: Snapshot, p: Patch): Snapshot {
  const out: any = { ...s, settings: p.settings ?? s.settings }
  for (const name of LISTS) {
    const rows = p[name] as any[] | undefined
    if (!rows?.length) continue
    const map = new Map((s[name] as any[]).map(r => [r[KEY[name]], r]))
    for (const r of rows) map.set(r[KEY[name]], r)
    out[name] = [...map.values()]
  }
  if (p.dropSessions) out.sessions = out.sessions.filter((x: { key: string }) => !p.dropSessions!.includes(x.key))
  return out
}

interface Ctx {
  snap: Snapshot
  /** 总是最新的记录；在事件里读取，不会拿到旧值 */
  latest: () => Snapshot
  save: (p: Patch) => void
  replaceAll: (s: Snapshot) => Promise<void>
  /** 存储不可用或写入失败 */
  broken: boolean
}
const StoreContext = createContext<Ctx | null>(null)

export function StoreProvider({ children, open = openStore }: { children: ReactNode; open?: () => Promise<Store> }) {
  const [snap, setSnap] = useState<Snapshot | null>(null)
  const [broken, setBroken] = useState(false)
  const ref = useRef<Snapshot | null>(null)
  const store = useRef<Store | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const set = useCallback((s: Snapshot) => { ref.current = s; setSnap(s) }, [])

  useEffect(() => {
    let live = true
    open().then(async s => {
      const first = await s.snapshot(new Date())
      if (!live) return
      store.current = s
      set(first)
      await s.save({ settings: first.settings }) // 记下第一次使用的日期，也顺便确认能写入
    }).catch(() => {
      if (!live) return
      setBroken(true)
      if (!ref.current) set(emptySnapshot(new Date()))
    })
    return () => { live = false }
  }, [open, set])

  const ctx = useMemo<Ctx | null>(() => snap && {
    snap, broken,
    latest: () => ref.current!,
    save(p) {
      set(merge(ref.current!, p))
      queue.current = queue.current.then(async () => {
        if (!store.current) return
        try { await store.current.save(p); } catch { setBroken(true) }
      })
    },
    async replaceAll(s) {
      await queue.current
      if (!store.current) throw new Error('no storage')
      await store.current.replaceAll(s)
      set(s)
    },
  }, [snap, broken, set])

  if (!ctx) return <main className="page"><p className="muted">正在打开…</p></main>
  return <StoreContext.Provider value={ctx}>{children}</StoreContext.Provider>
}

export function useStore(): Ctx {
  const c = useContext(StoreContext)
  if (!c) throw new Error('StoreProvider missing')
  return c
}
