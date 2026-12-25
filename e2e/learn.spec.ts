import { expect, test } from '@playwright/test'
import { answerAll, learnAll, paintEye, playRound, skipWish, spyAudio, tap } from './helpers'

test('from the kana test to lesson 1, next-day review, and lesson 2 unlocked', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.clock.install({ time: new Date('2026-12-23T09:00:00') })
  await spyAudio(page)
  await page.goto('./#/today')
  await skipWish(page)
  await page.getByRole('link', { name: '直接考测验' }).click()
  await answerAll(page)
  await expect(page.getByText('答对 40 题，共 40 题')).toBeVisible()
  await tap(page, page.getByRole('button', { name: '进入 N5' }))

  await expect(page.getByText('新学 8 个词', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: '出发' }).click()
  await learnAll(page)
  await tap(page, page.getByRole('button', { name: '回到地图' }))
  await expect(page.getByText('今天的学习完成了。')).toBeVisible()
  await page.getByRole('link', { name: '再来一局闯关' }).click()
  await playRound(page)
  await tap(page, page.getByRole('button', { name: '回到地图' }))
  await expect(page.getByRole('link', { name: /^连续学了 1 天/ })).toBeVisible()

  await page.clock.setFixedTime(new Date('2026-12-24T07:00:00'))
  await page.reload()
  await expect(page.getByRole('heading', { name: '复习 10 个' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^连续学了 1 天/ })).toBeVisible()
  await page.getByRole('link', { name: '开始复习' }).click()
  for (let i = 0; i < 10; i++) {
    await tap(page, page.getByRole('button', { name: '看答案' }))
    await tap(page, page.getByRole('button', { name: '记得', exact: true }))
  }
  await tap(page, page.getByRole('button', { name: '回到地图' }))
  await page.getByRole('link', { name: '出发' }).click()
  await learnAll(page)
  await tap(page, page.getByRole('link', { name: '做第 1 课测验' }))
  await answerAll(page)
  await expect(page.getByText('通过了。')).toBeVisible()
  await tap(page, page.getByRole('button', { name: '回到地图' }))

  await page.clock.setFixedTime(new Date('2026-12-25T07:00:00'))
  await page.reload()
  await expect(page.getByText(/第 2 课：东西是谁的/)).toBeVisible()
  expect(errors).toEqual([])
})

test('a wish, one painted eye, then the first kana lesson and its quiz', async ({ page }) => {
  await spyAudio(page)
  await page.goto('./')
  await page.getByRole('button', { name: '许一个愿' }).click()
  await page.getByRole('radio', { name: /考过 JLPT/ }).check({ force: true })
  await page.getByRole('button', { name: '把愿望交给达摩' }).click()
  await paintEye(page)
  await page.getByRole('button', { name: '一起出发' }).click()
  await page.getByRole('link', { name: '出发' }).click()
  await tap(page, page.getByRole('button', { name: '开始' }))
  for (let i = 0; i < 9; i++) await tap(page, page.getByRole('button', { name: '下一个' }))
  await tap(page, page.getByRole('button', { name: '做小测验' }))
  await answerAll(page)
  await tap(page, page.getByRole('button', { name: '回到地图' }))
  await expect(page.getByText('今天的学习完成了。')).toBeVisible()
})
