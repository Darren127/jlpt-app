import { expect, test } from '@playwright/test'

test('opens and plays the current and the next kana lesson without a network', async ({ page, context }) => {
  await page.goto('./#/kana/1')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('audio')).keys()).length)).toBeGreaterThanOrEqual(40)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: '开始' }).click()
  await page.getByRole('button', { name: '听发音' }).click()
  await page.waitForTimeout(500)
  await expect(page.getByText('重试')).toHaveCount(0)
  const played = await page.evaluate(async () => {
    const src = [...await (await caches.open('audio')).keys()].map(r => r.url).find(u => u.includes('k-3055'))! // さ，第 2 课
    const a = new Audio(src); await a.play(); return a.duration > 0
  })
  expect(played).toBe(true)
})
