import { expect, test } from '@playwright/test'
import { answerAll, skipWish, spyAudio, tap } from './helpers'

test('export, wipe, restore gives the same progress', async ({ page, browser }) => {
  await spyAudio(page)
  await page.goto('./#/kana-test')
  await answerAll(page)
  await tap(page, page.getByRole('button', { name: '进入 N5' }))
  await page.goto('./#/me')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出备份' }).click()])
  await expect(page.getByText(/备份已导出/)).toBeVisible()

  const other = await (await browser.newContext()).newPage()
  await other.goto('http://localhost:4173/#/me')
  await other.getByLabel('选择备份文件').setInputFiles(await file.path())
  await other.getByRole('button', { name: '覆盖并恢复' }).click()
  await expect(other.getByText('已恢复。')).toBeVisible()
  await other.reload()
  await other.getByRole('link', { name: '旅行' }).click()
  await skipWish(other)
  await expect(other.getByText('新学 8 个词', { exact: true })).toBeVisible()
})
