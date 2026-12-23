import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { loadLevel } from '../src/content/load'
import { openApp, settings } from './helpers'

const ready = { settings: settings(), lessons: [{ lessonId: 'n5-l01', blocksDone: 4 as const, bestScore: null, passed: false }] }
const pack = (await loadLevel('n5'))!
const test1 = pack.lessons[0].test
const choices = () => screen.findAllByRole('button', { name: /^选项/ })
async function answer(right: boolean, q: (typeof test1)[number]) {
  await userEvent.click((await choices())[right ? q.answer : (q.answer + 1) % q.choices.length])
  await userEvent.click(await screen.findByRole('button', { name: /下一题|看结果/ }))
}

test('tapping an answer twice counts once and does not skip a question', async () => {
  const { store } = await openApp('#/test/n5-l01', ready)
  const c = (await choices())[test1[0].answer]
  await userEvent.dblClick(c)
  expect(screen.getByText('第 1 题，共 10 题')).toBeVisible()
  await waitFor(async () => expect((await store.snapshot(new Date())).sessions[0].answers).toEqual([test1[0].answer]))
})
test('reopening continues at the same question', async () => {
  const { view, name } = await openApp('#/test/n5-l01', ready)
  for (let i = 0; i < 3; i++) await answer(true, test1[i])
  expect(await screen.findByText('第 4 题，共 10 题')).toBeVisible()
  view.unmount()
  await openApp('#/test/n5-l01', {}, s => s, name)
  expect(await screen.findByText('第 4 题，共 10 题')).toBeVisible()
})
test('says so when progress cannot be saved', async () => {
  await openApp('#/test/n5-l01', ready, s => ({ ...s, save: p => (p.sessions ? Promise.reject(new DOMException('full', 'QuotaExceededError')) : s.save(p)) }))
  await userEvent.click((await choices())[0])
  expect(await screen.findByText(/记录无法保存/)).toBeVisible()
})
test('says so when storage is not available at all', async () => {
  await openApp('#/today', {}, () => { throw new Error('blocked') })
  expect(await screen.findByText(/记录无法保存/)).toBeVisible()
})
test('below 80%: redo only the wrong ones, all right then passes', async () => {
  const { store } = await openApp('#/test/n5-l01', ready)
  for (let i = 0; i < 10; i++) await answer(i < 7, test1[i])
  expect(await screen.findByText(/答对 7 题/)).toBeVisible()
  expect((await store.snapshot(new Date())).lessons[0].passed).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: '重做错的 3 题' }))
  for (let i = 7; i < 10; i++) await answer(true, test1[i])
  await waitFor(async () => expect((await store.snapshot(new Date())).lessons[0].passed).toBe(true))
}, 20_000)
test('80% passes', async () => {
  const { store } = await openApp('#/test/n5-l01', ready)
  for (let i = 0; i < 10; i++) await answer(i < 8, test1[i])
  await waitFor(async () => expect((await store.snapshot(new Date())).lessons[0]).toMatchObject({ passed: true, bestScore: 0.8 }))
}, 20_000)
test('a listening question can be skipped when its audio fails, without counting as wrong', async () => {
  const { store } = await openApp('#/test/n5-l01', ready)
  for (let i = 0; i < 9; i++) await answer(true, test1[i])
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('x', 'NotSupportedError'))
  await userEvent.click(await screen.findByRole('button', { name: '播放录音' }))
  await userEvent.click(await screen.findByRole('button', { name: '跳过这题，不计分' }))
  await waitFor(async () => expect((await store.snapshot(new Date())).lessons[0]).toMatchObject({ passed: true, bestScore: 1 }))
}, 20_000)
