import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { loadLevel } from '../src/content/load'
import { StrokeOrder } from '../src/ui/components/StrokeOrder'
import { openApp, settings } from './helpers'

const pack = (await loadLevel('n5'))!
const passed = (id: string) => ({ lessonId: id, blocksDone: 4 as const, passed: true, bestScore: 1 })
const draw = (el: Element) => {
  fireEvent.pointerDown(el, { pointerId: 1, clientX: 10, clientY: 10 })
  fireEvent.pointerMove(el, { pointerId: 1, clientX: 40, clientY: 60 })
  fireEvent.pointerUp(el, { pointerId: 1 })
}

test('the home page marks finished kana lessons with a flower and shows where you are', async () => {
  await openApp('#/today', { settings: settings({ kanaPassed: false }), lessons: [passed('kana-1'), passed('kana-2')] })
  expect(await screen.findByRole('heading', { level: 1, name: '五十音 第 3 课' })).toBeVisible()
  const cells = within(screen.getByRole('list', { name: '五十音的进度' })).getAllByRole('listitem')
  expect(cells).toHaveLength(10)
  expect(cells.map(c => c.getAttribute('aria-label'))).toEqual(expect.arrayContaining(['第 1 课，已通过', '第 3 课，正在学', '第 4 课，未解锁']))
  expect(cells[1].querySelector('.hana')).not.toBeNull()
  expect(cells[2].querySelector('.hana')).toBeNull()
})
test('the home page shows N5 lessons after kana', async () => {
  await openApp('#/today', { settings: settings(), lessons: [passed('n5-l01')] })
  expect(await screen.findByRole('heading', { level: 1, name: 'N5 第 2 课' })).toBeVisible()
  expect(within(screen.getByRole('list', { name: 'N5 的进度' })).getAllByRole('listitem')).toHaveLength(pack.lessons.length)
  expect(screen.getByText('文字词汇')).toBeVisible()
})
test('passing a lesson test earns a flower', async () => {
  await openApp('#/test/n5-l01', { settings: settings(), lessons: [{ lessonId: 'n5-l01', blocksDone: 4, passed: false, bestScore: null }] })
  for (const q of pack.lessons[0].test) {
    await userEvent.click((await screen.findAllByRole('button', { name: /^选项/ }))[q.answer])
    await userEvent.click(await screen.findByRole('button', { name: /下一题|看结果/ }))
  }
  expect(await screen.findByText('よくできました')).toBeVisible()
  expect(document.querySelector('.stamp .hana')).not.toBeNull()
})
test('failing a lesson test does not', async () => {
  await openApp('#/test/n5-l01', { settings: settings(), lessons: [{ lessonId: 'n5-l01', blocksDone: 4, passed: false, bestScore: null }] })
  for (const q of pack.lessons[0].test) {
    await userEvent.click((await screen.findAllByRole('button', { name: /^选项/ }))[(q.answer + 1) % q.choices.length])
    await userEvent.click(await screen.findByRole('button', { name: /下一题|看结果/ }))
  }
  expect(await screen.findByRole('button', { name: /重做错的/ })).toBeVisible()
  expect(screen.queryByText('よくできました')).toBeNull()
})
test('a kana can be traced with a finger, wiped, and kept in the practice squares', async () => {
  const { container } = render(<StrokeOrder text="な" />)
  await userEvent.click(screen.getByRole('button', { name: '描一描' }))
  const pad = screen.getByRole('img', { name: '描「な」' })
  const ink = () => pad.querySelectorAll('.ink')
  const save = screen.getByRole('button', { name: '写好了' })
  expect(save).toBeDisabled()
  draw(pad)
  expect(ink()).toHaveLength(1)
  await userEvent.click(screen.getByRole('button', { name: '擦掉' }))
  expect(ink()).toHaveLength(0)
  draw(pad); draw(pad)
  expect(ink()).toHaveLength(2)
  await userEvent.click(save)
  expect(ink()).toHaveLength(0)
  expect(container.querySelectorAll('.squares .ink')).toHaveLength(2)
  await userEvent.click(screen.getByRole('button', { name: '看笔顺' }))
  expect(screen.getByRole('button', { name: '「な」的笔顺，点一下重播' })).toBeVisible()
})
test('a second finger does not disturb the stroke', async () => {
  render(<StrokeOrder text="きゃ" />)
  await userEvent.click(screen.getByRole('button', { name: '描一描' }))
  const pad = screen.getByRole('img', { name: '描「きゃ」' })
  fireEvent.pointerDown(pad, { pointerId: 1, clientX: 1, clientY: 1 })
  fireEvent.pointerDown(pad, { pointerId: 2, clientX: 90, clientY: 90 })
  fireEvent.pointerMove(pad, { pointerId: 2, clientX: 95, clientY: 95 })
  fireEvent.pointerUp(pad, { pointerId: 1 })
  expect(pad.querySelectorAll('.ink')).toHaveLength(1)
})
