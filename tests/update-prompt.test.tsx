import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { emptySnapshot, openStore } from '../src/data/db'
import { App } from '../src/ui/App'
import { StoreProvider } from '../src/ui/store'
import { UpdatePrompt } from '../src/ui/UpdatePrompt'

test('a new version is offered on the home page only, and never applied by itself', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue()
  const apply = vi.fn()
  const store = await openStore('upd')
  await store.save({ settings: { ...emptySnapshot(new Date()).settings, wish: null } })
  location.hash = '#/kana-test'
  const open = async () => store
  render(<StoreProvider open={open}><App update={<UpdatePrompt ready onUpdate={apply} />} /></StoreProvider>)
  expect(await screen.findByText('第 1 题，共 40 题')).toBeVisible()
  expect(screen.queryByText('有新版本')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: '退出，进度会保留' }))
  expect(await screen.findByText('有新版本')).toBeVisible()
  expect(apply).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: '现在更新' }))
  expect(apply).toHaveBeenCalledOnce()
})
