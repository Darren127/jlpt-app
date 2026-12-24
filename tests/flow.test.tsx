import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { loadLevel } from '../src/content/load'
import { newCard } from '../src/core/srs'
import { dayKey } from '../src/core/today'
import { tapGuard } from '../src/ui/components/Bits'
import { openApp, settings } from './helpers'

const pack = (await loadLevel('n5'))!
const now = () => new Date()
const click = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const lesson = (id: string, blocksDone: 1 | 3 | 4, index: number) => ({
  settings: settings(), lessons: [{ lessonId: id, blocksDone, passed: false, bestScore: null }],
  sessions: [{ key: `step-${id}-${blocksDone}`, index, answers: [], questionIds: [], updatedAt: '' }],
})
afterEach(() => { tapGuard.ms = 0; vi.useRealTimers() })

test('the home page notices a new day when the app comes back', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 23, 21, 0) })
  await openApp('#/today', { settings: settings(), log: [{ date: '2026-12-23', blocks: 2, reviews: 0 }], cards: [newCard('n5-w001', new Date())] })
  expect(await screen.findByText('今天的学习完成了。')).toBeVisible()
  vi.setSystemTime(new Date(2026, 11, 24, 8, 0))
  expect(screen.queryByText('复习 1 个')).toBeNull()
  // 机器慢时，监听可能比画面晚一点装好，所以重复发信号
  await waitFor(() => {
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(screen.getByText('复习 1 个')).toBeVisible()
  })
  expect(screen.getByText(/^然后：/)).toHaveTextContent('第 1 课：自我介绍')
})
test('a double tap on 看答案 does not rate the card', async () => {
  tapGuard.ms = 300
  const { store } = await openApp('#/review', { settings: settings(), cards: [newCard('n5-w002', new Date(Date.now() - 3 * 86_400_000))] })
  fireEvent.click(await screen.findByRole('button', { name: '看答案' }))
  fireEvent.click(await screen.findByRole('button', { name: '记得' }))
  expect(screen.getByRole('button', { name: '记得' })).toBeVisible()
  await new Promise(r => setTimeout(r, 350))
  fireEvent.click(screen.getByRole('button', { name: '记得' }))
  await waitFor(async () => expect((await store.snapshot(now())).cards[0].reps).toBe(1))
})
test('practice counts as done even when leaving on the result screen', async () => {
  const { store } = await openApp('#/learn/n5-l01', { ...lesson('n5-l01', 1, 6), settings: settings({ minutes: 10 }) })
  for (const q of pack.lessons[0].practice) {
    await userEvent.click((await screen.findAllByRole('button', { name: /^选项/ }))[q.answer])
    await click(/下一题|看结果/)
  }
  expect(await screen.findByText('答对 5 题，共 5 题')).toBeVisible()
  await waitFor(async () => {
    const s = await store.snapshot(now())
    expect(s.lessons[0].blocksDone).toBe(2)
    expect(s.cards).toHaveLength(6)
    expect(s.log).toMatchObject([{ date: dayKey(now()), blocks: 1 }])
    expect(s.sessions).toEqual([])
  })
  await click('继续')
  expect(await screen.findByText('今天的新内容学完了。')).toBeVisible()
})
test('listening questions can be skipped when the dialogue does not play', async () => {
  await openApp('#/learn/n5-l02', { ...lesson('n5-l02', 3, 6), lessons: [
    { lessonId: 'n5-l01', blocksDone: 4, passed: true, bestScore: 1 }, { lessonId: 'n5-l02', blocksDone: 3, passed: false, bestScore: null }] })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('x', 'NotSupportedError'))
  await click('播放对话')
  await click('跳过这题，不计分')
  await click('跳过这题，不计分')
  expect(await screen.findByText('答对 0 题，共 0 题')).toBeVisible()
})
test('brushing up kana after graduating keeps the N5 lesson of the day', async () => {
  const { store } = await openApp('#/kana/1', { settings: settings(), sessions: [{ key: 'step-kana-1', index: 10, answers: [], questionIds: [], updatedAt: '' }] })
  await click('做小测验')
  await waitFor(async () => expect((await store.snapshot(now())).lessons[0].lessonId).toBe('kana-1'))
  location.hash = '#/today'
  expect(await screen.findByText('新学 8 个词')).toBeVisible()
})
test('a failed write is retried with the next one and the warning goes away', async () => {
  let fail = true
  const { store } = await openApp('#/learn/n5-l01', { settings: settings() }, s => ({ ...s, save: p => (fail && p.sessions ? Promise.reject(new Error('x')) : s.save(p)) }))
  await click('下一个')
  expect(await screen.findByText('记录无法保存')).toBeVisible()
  expect((await store.snapshot(now())).sessions).toEqual([])
  fail = false
  await click('下一个')
  await waitFor(() => expect(screen.queryByText('记录无法保存')).toBeNull())
  expect((await store.snapshot(now())).sessions[0].index).toBe(2)
  await click('上一个')
  expect(await screen.findByRole('heading', { name: '学生' })).toBeVisible()
})
