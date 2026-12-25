import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { newCard } from '../src/core/srs'
import { dayKey } from '../src/core/today'
import { loadLevel } from '../src/content/load'
import { openApp, settings } from './helpers'

const pack = (await loadLevel('n5'))!
const now = () => new Date()
const click = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const passed = (id: string, over = {}) => ({ lessonId: id, blocksDone: 4 as const, passed: true, bestScore: 1, ...over })
const tokyo = [1, 2, 3, 4, 5].map(i => `n5-l0${i}`)

test('the first time, you make a wish and paint one eye; it is asked only once', async () => {
  const { store, view } = await openApp('#/today')
  await click('许一个愿')
  await userEvent.click(screen.getByRole('radio', { name: /去日本旅行/ }))
  await click('把愿望交给达摩')
  const pad = await screen.findByRole('img', { name: '用手指把达摩的眼睛涂黑' })
  // 只碰一下不算
  fireEvent.pointerDown(pad, { pointerId: 1, clientX: 77, clientY: 56 })
  fireEvent.pointerUp(pad, { pointerId: 1, clientX: 77, clientY: 56 })
  expect((await store.snapshot(now())).settings.wish).toBeUndefined()
  fireEvent.pointerDown(pad, { pointerId: 1, clientX: 68, clientY: 47 })
  for (let y = 47; y <= 66; y += 3) for (let x = 66; x <= 89; x += 3) fireEvent.pointerMove(pad, { pointerId: 1, clientX: x, clientY: y })
  fireEvent.pointerUp(pad, { pointerId: 1 })
  expect(await screen.findByRole('heading', { name: '它看见你了！' }, { timeout: 2000 })).toBeVisible()
  expect(await screen.findByRole('heading', { name: '约好了' }, { timeout: 2000 })).toBeVisible()
  expect((await store.snapshot(now())).settings.wish).toEqual({ kind: 'travel', text: '去日本，自己点菜、问路、聊天' })
  await click('一起出发')
  expect(await screen.findByRole('heading', { name: '平假名村' })).toBeVisible()
  const { settings: s } = await store.snapshot(now())
  view.unmount()
  await openApp('#/today', { settings: s })
  expect(await screen.findByRole('heading', { name: '平假名村' })).toBeVisible()
})
test('the wish can wait, and can be written by hand later', async () => {
  const { store } = await openApp('#/today', { settings: { ...settings(), wish: undefined } })
  await click('以后再说')
  expect(await screen.findByRole('heading', { name: '第 1 站：东京' })).toBeVisible()
  await waitFor(async () => expect((await store.snapshot(now())).settings.wish).toBeNull())
  await userEvent.click(within(screen.getByRole('navigation')).getByRole('link', { name: '我' }))
  await userEvent.click(await screen.findByRole('link', { name: '许一个愿' }))
  await click('许一个愿')
  await userEvent.click(screen.getByRole('radio', { name: '自己写' }))
  const give = screen.getByRole('button', { name: '把愿望交给达摩' })
  expect(give).toBeDisabled()
  await userEvent.type(screen.getByRole('textbox', { name: '写下你的愿望' }), '看懂日文菜单')
  await userEvent.click(give)
  await click('帮我画好')
  await userEvent.click(await screen.findByRole('button', { name: '一起出发' }, { timeout: 2500 }))
  expect(await screen.findByText('看懂日文菜单')).toBeVisible()
  await userEvent.click(screen.getByRole('link', { name: '改愿望' }))
  await userEvent.click(await screen.findByRole('radio', { name: /考过 JLPT/ }))
  await click('就是这个愿望')
  expect(await screen.findByText('从 N5 一路考到 N1')).toBeVisible()
  expect((await store.snapshot(now())).settings.wish).toEqual({ kind: 'exam', text: '从 N5 一路考到 N1' })
})
test('the daruma speaks when tapped, in Japanese with a translation; quietly if the sound is off', async () => {
  await openApp('#/today', { settings: settings({ sound: false }) })
  const pal = await screen.findByRole('button', { name: /^达摩。点一下/ })
  expect(screen.getByText('初次见面，请多关照！')).toBeVisible()
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  await userEvent.click(pal)
  expect(screen.queryByText('初次见面，请多关照！')).toBeNull()
  const said = screen.getByRole('button', { name: /^听达摩说：/ })
  expect(play).not.toHaveBeenCalled()
  await userEvent.click(said) // 自己点喇叭，声音关着也可以听
  expect(play).toHaveBeenCalledOnce()
})
test('words learned today can be heard again on the map', async () => {
  const d = now(), tomorrow = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
  const cards = pack.lessons[0].wordIds.slice(0, 8).map(id => ({ ...newCard(id, d), due: tomorrow }))
  await openApp('#/today', { settings: settings(), cards, log: [{ date: dayKey(d), blocks: 2, reviews: 0 }], lessons: [passed('n5-l01', { passed: false, blocksDone: 2 })] })
  expect(await screen.findByText('今天新学了 8 个：')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: `听「${pack.words[0].surface}」，${pack.words[0].meaning}` }))
  expect((vi.mocked(HTMLMediaElement.prototype.play).mock.contexts.at(-1) as HTMLMediaElement).src).toContain(pack.words[0].audio)
})
test('finishing a station: the day is kept, the stamp comes with a letter', async () => {
  const lessons = tokyo.map((id, i) => (i < 4 ? passed(id, { passedAt: '2026-01-0' + (i + 1) }) : passed(id, { passed: false, bestScore: null })))
  const { store } = await openApp('#/test/n5-l05', { settings: settings(), lessons })
  for (const q of pack.lessons[4].test) {
    await userEvent.click((await screen.findAllByRole('button', { name: /^选项/ }))[q.answer])
    await click(/下一题|看结果/)
  }
  expect(await screen.findByText('得到东京印章！')).toBeVisible()
  await waitFor(async () => expect((await store.snapshot(now())).lessons.find(l => l.lessonId === 'n5-l05')).toMatchObject({ passed: true, passedAt: dayKey(now()) }))
  await userEvent.click(screen.getByRole('link', { name: '读达摩的来信' }))
  expect(await screen.findByRole('heading', { name: '东京的来信' })).toBeVisible()
  expect(screen.getByText(/你学会了 80 个词、10 个汉字和 10 个语法/)).toBeVisible()
})
test('passing the test again does not change the day', async () => {
  const { store } = await openApp('#/test/n5-l01', { settings: settings(), lessons: [passed('n5-l01', { passedAt: '2026-01-02' })] })
  for (const q of pack.lessons[0].test) {
    await userEvent.click((await screen.findAllByRole('button', { name: /^选项/ }))[q.answer])
    await click(/下一题|看结果/)
  }
  await screen.findByText('通过了。')
  await waitFor(async () => expect((await store.snapshot(now())).log).toHaveLength(1))
  expect((await store.snapshot(now())).lessons[0].passedAt).toBe('2026-01-02')
})
test('no letter before the station is finished', async () => {
  await openApp('#/letter/tokyo', { settings: settings(), lessons: [passed('n5-l01')] })
  expect(await screen.findByRole('heading', { name: '找不到这一页' })).toBeVisible()
})
