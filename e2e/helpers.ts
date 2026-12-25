import { expect, type Locator, type Page } from '@playwright/test'
import kana from '../content/kana.json' with { type: 'json' }
import chunks from '../content/chunks.json' with { type: 'json' }
import n5 from '../content/n5.json' with { type: 'json' }

const bare = (s: string) => s.replace(/\{([^|]+)\|[^}]+\}/g, '$1')
type Q = { id: string; choices: string[]; answer: number }
const all: Q[] = n5.lessons.flatMap(l => [...l.practice, ...l.test, ...l.passage.questions]) as Q[]

/** 底部按钮有连点保护，测试要像人一样隔一会儿再点 */
export async function tap(page: Page, target: Locator) {
  await page.waitForTimeout(310)
  await target.click()
}

/** 第一次打开会先请人许愿 */
export const skipWish = (page: Page) => page.getByRole('button', { name: '以后再说' }).click()
/** 用鼠标把达摩的眼睛涂满 */
export async function paintEye(page: Page) {
  const pad = page.getByRole('img', { name: '用手指把达摩的眼睛涂黑' })
  await expect(pad).toBeVisible()
  await page.waitForTimeout(1000) // 等镜头推近
  const b = (await page.locator('.eye-pad .ring').boundingBox())!, r = b.width / 2, x = b.x + r, y = b.y + r
  await page.mouse.move(x - r * .7, y - r * .7)
  await page.mouse.down()
  for (let k = -.7; k <= .75; k += .18) { await page.mouse.move(x - r * .8, y + r * k, { steps: 6 }); await page.mouse.move(x + r * .8, y + r * (k + .09), { steps: 6 }) }
  await page.mouse.up()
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

/** 玩完一局闯关，全部答对。只用于 N5 的词。 */
export async function playRound(page: Page) {
  const text = (l: Locator) => l.evaluateAll(els => els.map(e => { const c = e.cloneNode(true) as Element; c.querySelectorAll('rt').forEach(r => r.remove()); return c.textContent! }))
  const heard = () => page.evaluate(() => (window as any).lastAudio.match(/audio\/(.+)\.mp3/)[1] as string)
  for (;;) {
    const title = page.locator('.game h2')
    const more = page.getByRole('button', { name: '继续爬' })
    await expect(title.or(page.getByText('过关了。')).or(more).first()).toBeVisible()
    if (await page.getByText('过关了。').isVisible()) return
    if (await more.isVisible()) { await tap(page, more); continue }
    const kind = await title.textContent()
    if (kind === '配对') {
      const [ja, zh] = [page.locator('.match > .stack').nth(0).getByRole('button'), page.locator('.match > .stack').nth(1).getByRole('button')]
      const [left, right] = [await text(ja), await text(zh)]
      for (const [i, w] of left.entries()) {
        await ja.nth(i).click()
        await zh.nth(right.indexOf(n5.words.find(x => x.surface === w)!.meaning)).click()
      }
    } else if (kind === '听到的是什么意思？' || kind === '点出对的图') {
      const id = await heard()
      await page.getByRole('button', { name: `：${n5.words.find(w => w.id === id)!.meaning}` }).first().click()
    } else {
      const id = await heard()
      const word = n5.words.find(w => w.id === id)
      const parts = word ? word.reading.match(/[ぁ-ヴー][ゃゅょァィゥェォャュョヮ]?/g)! : (chunks as Record<string, string[]>)[id].map(p => bare(p).replace(/[、。]$/, ''))
      for (const p of parts) {
        const bank = page.locator('.bank button')
        await bank.nth((await text(bank)).indexOf(p)).click()
      }
      await page.getByRole('button', { name: '检查' }).click()
    }
    await expect(page.getByText(/^(答对了|连对)/)).toBeVisible()
    await tap(page, page.getByRole('button', { name: /^(下一题|看结果)$/ }))
  }
}
