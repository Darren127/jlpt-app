import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { exportBackup, parseBackup } from '../src/data/backup'
import { emptySnapshot } from '../src/data/db'
import { openApp, settings } from './helpers'

const played = () => vi.mocked(HTMLMediaElement.prototype.play).mock.contexts.at(-1) as unknown as HTMLAudioElement

test('slow speech can be switched on while studying, and is remembered', async () => {
  const { store, view, name } = await openApp('#/learn/n5-l01', { settings: settings() })
  await userEvent.click(await screen.findByRole('button', { name: '听发音' }))
  expect(played().playbackRate).toBe(1)
  await userEvent.click(screen.getByRole('button', { name: '语速：正常，点一下改为慢速' }))
  await userEvent.click(screen.getByRole('button', { name: '听发音' }))
  expect(played().playbackRate).toBe(0.7)
  await waitFor(async () => expect((await store.snapshot(new Date())).settings.speed).toBe('slow'))
  view.unmount()
  await openApp('#/kana-chart', {}, s => s, name)
  await userEvent.click(await screen.findByRole('button', { name: /あ/ }))
  expect(played().playbackRate).toBe(0.7)
})
test('the sound already playing changes speed at once', async () => {
  await openApp('#/learn/n5-l01', { settings: settings() })
  await userEvent.click(await screen.findByRole('button', { name: '听发音' }))
  const a = played()
  await userEvent.click(screen.getByRole('button', { name: /^语速/ }))
  expect(a.playbackRate).toBe(0.7)
})
test('speed can also be set on the Me page', async () => {
  const { store } = await openApp('#/me', { settings: settings() })
  expect(await screen.findByRole('radio', { name: '正常' })).toBeChecked()
  await userEvent.click(screen.getByRole('radio', { name: '慢速' }))
  await waitFor(async () => expect((await store.snapshot(new Date())).settings.speed).toBe('slow'))
})
test('backups made before this setting existed still restore', () => {
  const s = emptySnapshot(new Date())
  delete s.settings.speed
  expect(parseBackup(exportBackup(s, new Date())).ok).toBe(true)
  expect(parseBackup(exportBackup({ ...s, settings: { ...s.settings, speed: 'x' as never } }, new Date())).ok).toBe(false)
})
