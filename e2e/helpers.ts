import { expect, type Locator, type Page } from '@playwright/test'
import kana from '../content/kana.json' with { type: 'json' }
import n5 from '../content/n5.json' with { type: 'json' }

const bare = (s: string) => s.replace(/\{([^|]+)\|[^}]+\}/g, '$1')
type Q = { id: string; choices: string[]; answer: number }
const all: Q[] = n5.lessons.flatMap(l => [...l.practice, ...l.test, ...l.passage.questions]) as Q[]

/** 底部按钮有连点保护，测试要像人一样隔一会儿再点 */
export async function tap(page: Page, target: Locator) {
  await page.waitForTimeout(310)
  await target.click()
}

/** 按题目内容找答案。五十音题：看字用读音，听音用正在播放的文件。 */
export async function answerAll(page: Page) {
  for (;;) {
    const label = page.getByText(/^第 \d+ 题，共 \d+ 题$/)
    await expect(label.or(page.getByText(/^答对 \d+ 题/))).toBeVisible()
    if (!(await label.isVisible())) return
    const options = page.getByRole('button', { name: /^选项/ })
    const names = (await options.allTextContents()).map(t => t.trim())
    const see = page.locator('.study .cells')
    let right: number
    if (await see.isVisible()) {
      const ch = await see.textContent()
      right = names.findIndex(n => n.slice(1) === kana.find(k => k.char === ch)!.romaji)
    } else {
      const aria = await options.evaluateAll(els => els.map(e => e.getAttribute('aria-label')!.replace(/^选项 \d：/, '')))
      const q = all.find(q => q.choices.length === aria.length && q.choices.every((c, i) => bare(c) === aria[i]))
      if (q) right = q.answer
      else {
        const id = await page.evaluate(() => (window as any).lastAudio.match(/audio\/(.+)\.mp3/)[1])
        right = aria.indexOf(kana.find(k => k.id === id)!.char)
      }
    }
    await options.nth(right).click()
    await tap(page, page.getByRole('button', { name: /^(下一题|看结果)$/ }))
  }
}
/** 记下最近播放的音频，用来回答听音题 */
export const spyAudio = (page: Page) => page.addInitScript(() => {
  const A = window.Audio
  window.Audio = function (src?: string) { (window as any).lastAudio = src; return new A(src) } as unknown as typeof Audio
})
/** 一直点主要按钮，直到学完当天的新内容 */
export async function learnAll(page: Page) {
  for (;;) {
    const more = page.getByRole('button', { name: /^(下一个|学完这一段|继续)$/ })
    const quiz = page.getByText(/^第 \d+ 题，共/)
    const end = page.getByText(/^(今天的新内容学完了。|这一课的内容学完了。)$/)
    await expect(more.or(quiz).or(end).first()).toBeVisible()
    if (await end.isVisible()) return
    if (await quiz.isVisible()) await answerAll(page)
    else await tap(page, more)
  }
}
