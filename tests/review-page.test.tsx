import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { newCard } from '../src/core/srs'
import { openApp, settings } from './helpers'

const old = new Date(Date.now() - 3 * 86_400_000)
const go = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

test('a forgotten card comes back at the end and is scheduled once', async () => {
  const { store } = await openApp('#/review', { settings: settings(), cards: [newCard('n5-w002', old), newCard('n5-w006', old)] })
  await go('看答案'); await go('不记得')
  await go('看答案'); await go('记得')
  expect(await screen.findByText('再看一次刚才不记得的')).toBeVisible()
  await go('看答案'); await go('记得')
  expect(await screen.findByText('复习完成')).toBeVisible()
  await waitFor(async () => {
    const s = await store.snapshot(new Date())
    expect(s.cards.map(c => c.reps)).toEqual([1, 1])
    expect(s.log[0].reviews).toBe(2)
  })
})
test('kana, kanji and grammar cards all have an answer side', async () => {
  await openApp('#/review', { settings: settings(), cards: ['k-3042', 'n5-k001', 'n5-g001'].map(i => newCard(i, old)) })
  for (let i = 0; i < 3; i++) { await go('看答案'); await go('记得') }
  expect(await screen.findByText('复习完成')).toBeVisible()
})
