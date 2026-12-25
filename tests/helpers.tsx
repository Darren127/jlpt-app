import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { emptySnapshot, openStore, type Patch, type Store } from '../src/data/db'
import { StoreProvider } from '../src/ui/store'
import { App } from '../src/ui/App'

let n = 0
/** 用全新的数据库打开整个 APP */
export async function openApp(route: string, patch: Patch = {}, wrap: (s: Store) => Store = s => s, name = `app-${n++}`) {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue()
  const store = await openStore(name)
  await store.save(patch)
  location.hash = route
  const view = render(<StoreProvider open={async () => wrap(store)}><App /></StoreProvider>)
  return { store, view, name }
}
/** 已经问过愿望的人；第一次打开的样子见 wish.test.tsx */
export const settings = (over = {}) => ({ ...emptySnapshot(new Date()).settings, kanaPassed: true, wish: null, ...over })
