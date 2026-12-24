import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { newCard } from '../src/core/srs'
import { exportBackup } from '../src/data/backup'
import { emptySnapshot } from '../src/data/db'
import { openApp, settings } from './helpers'

const now = new Date()
const backup = (text: string) => new File([text], 'b.json', { type: 'application/json' })
const good = exportBackup({ ...emptySnapshot(now), cards: [newCard('n5-w002', now)] }, new Date(2026, 0, 2))
const pick = async (text: string) => userEvent.upload(await screen.findByLabelText('选择备份文件'), backup(text))

test('restore asks first, cancel changes nothing, confirm replaces', async () => {
  const { store } = await openApp('#/me', { settings: settings(), cards: [newCard('n5-w001', now)] })
  const ids = async () => (await store.snapshot(now)).cards.map(c => c.id)
  await pick(good)
  expect(await screen.findByText(/2026年1月2日/)).toBeVisible()
  expect(screen.getByText(/会覆盖现在的记录/)).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: '取消' }))
  expect(await ids()).toEqual(['n5-w001'])
  await pick(good)
  await userEvent.click(await screen.findByRole('button', { name: '覆盖并恢复' }))
  await waitFor(async () => expect(await ids()).toEqual(['n5-w002']))
})
test('each bad file gets its own message', async () => {
  await openApp('#/me', { settings: settings() })
  await pick('{"a'); expect(await screen.findByText(/文件已损坏/)).toBeVisible()
  await pick('{}'); expect(await screen.findByText(/不是本 APP 的备份/)).toBeVisible()
  await pick(good.replace('"version":1', '"version":9')); expect(await screen.findByText(/先更新 APP/)).toBeVisible()
})
test('30 minutes a day gives the whole lesson', async () => {
  const { store } = await openApp('#/me', { settings: settings() })
  await userEvent.click(await screen.findByRole('radio', { name: '30 分钟' }))
  await waitFor(async () => expect((await store.snapshot(now)).settings.minutes).toBe(30))
  await userEvent.click(within(screen.getByRole('navigation')).getByRole('link', { name: '旅行' }))
  expect(await screen.findByText('新学 16 个词')).toBeVisible()
})
