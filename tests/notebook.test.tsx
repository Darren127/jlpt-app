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

test('kana lessons are walked in two villages before the trip', async () => {
  await openApp('#/today', { settings: settings({ kanaPassed: false }), lessons: [passed('kana-1'), passed('kana-2')] })
  expect(await screen.findByRole('heading', { level: 1, name: '平假名村' })).toBeVisible()
  const stops = within(screen.getByRole('list', { name: '平假名村的路线' })).getAllByRole('listitem')
  expect(stops).toHaveLength(6)
  expect(within(stops[0]).getByRole('link', { name: /第 1 课.*已通过/ })).toBeVisible()
  expect(within(stops[2]).getByRole('link', { name: /正在学/ })).toBeVisible()
  expect(screen.getByRole('link', { name: '出发' })).toHaveAttribute('href', '#/kana/3')
})
test('passing a lesson test earns a flower', async () => {
  await openApp('#/test/n5-l01', { settings: settings(), lessons: [{ lessonId: 'n5-l01', blocksDone: 4, passed: false, bestScore: null }] })
  for (const q of pack.lessons[0].test) {
    await userEvent.click((await screen.findAllByRole('button', { name: /^选项/ }))[q.answer])
    await userEvent.click(await screen.findByRole('button', { name: /下一题|看结果/ }))
  }
  expect(await screen.findByText('よくできました')).toBeVisible()
  expect(document.querySelector('.stamp .hana')).not.toBeNull()
  expect(screen.getByText('再过 4 课，得到东京印章')).toBeVisible()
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
