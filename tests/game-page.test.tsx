import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { plain } from '../src/core/furigana'
import { morae } from '../src/core/game'
import { newCard } from '../src/core/srs'
import { dayKey } from '../src/core/today'
import { loadLevel } from '../src/content/load'
import { openApp, settings } from './helpers'

const pack = (await loadLevel('n5'))!
const passed = (id: string) => ({ lessonId: id, blocksDone: 4 as const, passed: true, bestScore: 1 })
const examples = [...pack.words.map(w => w.example), ...pack.grammar.flatMap(g => g.examples)]
let heard = ''
const listenIn = () => vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) { heard = this.src.match(/audio\/.+\.mp3/)![0]; return Promise.resolve() })
const lineOf = (el: Element) => { const c = el.cloneNode(true) as Element; c.querySelectorAll('rt').forEach(r => r.remove()); return c.textContent! }

/** 答一题。wrong：故意答错 */
async function solve(wrong = false) {
  const title = (await screen.findByRole('heading', { level: 2 })).textContent
  if (title === '配对') {
    const [ja, zh] = [...document.querySelectorAll('.match > .stack')].map(s => [...s.querySelectorAll('button')])
    const mean = (b: Element) => pack.words.find(w => w.surface === lineOf(b))!.meaning
    if (wrong) { await userEvent.click(ja[0]); await userEvent.click(zh.find(z => z.textContent !== mean(ja[0]))!) }
    for (const j of ja) { const m = mean(j); await userEvent.click(j); await userEvent.click(zh.find(z => z.textContent === m)!) }
  } else if (title === '听到的是什么意思？' || title === '点出对的图') {
    const want = pack.words.find(w => w.audio === heard)!.meaning
    const options = screen.getAllByRole('button', { name: /^选项/ })
    await userEvent.click(options.find(o => (o.getAttribute('aria-label')!.slice(5) === want) !== wrong)!)
  } else {
    const word = pack.words.find(w => w.audio === heard)
    const parts = word ? morae(word.reading) : examples.find(e => e.audio === heard)!.parts!.map(p => plain(p).replace(/[、。]$/, ''))
    const order = wrong ? (word ? parts.slice(0, 1) : [...parts].reverse()) : parts
    for (const p of order) await userEvent.click(within(screen.getByRole('group', { name: /^可以选的/ })).getAllByRole('button').find(b => lineOf(b) === p)!)
    await userEvent.click(screen.getByRole('button', { name: '检查' }))
  }
}
const next = async () => userEvent.click(await screen.findByRole('button', { name: /^(下一题|看结果|站起来)$/ }))
const learned = { settings: settings(), lessons: [passed('n5-l01'), passed('n5-l02')] }

test('a round: the missed question comes back, five in a row is cheered, the day counts, lessons do not change', async () => {
  const { store } = await openApp('#/today', learned)
  listenIn()
  await userEvent.click(await screen.findByRole('link', { name: '闯关' }))
  await solve(true)
  expect(await screen.findByText('没关系，再站起来')).toBeVisible()
  await next()
  for (let i = 0; i < 8; i++) {
    if (i === 7) expect(screen.getByText('答错过的题，再来一次')).toBeVisible()
    await solve()
    expect(await screen.findByText(i ? `答对了，连对 ${i + 1} 题` : '答对了')).toBeVisible()
    await next()
    if (i === 4) { expect(screen.getByRole('heading', { name: '连对 5 题' })).toBeVisible(); await userEvent.click(screen.getByRole('button', { name: '继续爬' })) }
  }
  expect(await screen.findByText('过关了。')).toBeVisible()
  expect(screen.getByText('7 / 8 题')).toBeVisible()
  expect(screen.getByText('1 天')).toBeVisible()
  const s = await store.snapshot(new Date())
  expect(s.log).toEqual([{ date: dayKey(new Date()), blocks: 0, reviews: 0, games: 1 }])
  expect(s.lessons).toEqual(learned.lessons)
  expect(s.stats).toEqual([])
  await userEvent.click(screen.getByRole('button', { name: '回到地图' }))
  expect(await screen.findByText('新学 8 个词')).toBeVisible() // 闯关不占用新课的份量
  await userEvent.click(screen.getByRole('link', { name: /^连续学了 1 天/ }))
  expect(await screen.findByRole('heading', { name: '连续学了 1 天' })).toBeVisible()
  expect(screen.getByRole('listitem', { name: /今天，学过了/ })).toBeVisible()
})
test('after a section you can play, then go on with the same lesson', async () => {
  await openApp('#/learn/n5-l01', { settings: settings(), sessions: [{ key: 'step-n5-l01-0', index: 3, answers: [], questionIds: [], updatedAt: '' }] })
  listenIn()
  await userEvent.click(await screen.findByRole('button', { name: '学完这一段' }))
  expect(await screen.findByText('这一段学完了。')).toBeVisible()
  await userEvent.click(screen.getByRole('link', { name: '闯关' }))
  for (let i = 0; i < 8; i++) { await solve(); await next(); if (i === 4) await userEvent.click(screen.getByRole('button', { name: '继续爬' })) }
  await userEvent.click(await screen.findByRole('button', { name: '继续学' }))
  expect(await screen.findByRole('button', { name: '下一个' })).toBeVisible()
})
test('the daruma does not shout over the next question', async () => {
  await openApp('#/game', learned)
  listenIn()
  for (let i = 0; i < 5; i++) { await solve(); await next() }
  await userEvent.click(screen.getByRole('button', { name: '继续爬' }))
  heard = '' // 点了以后不能再喊
  await new Promise(r => setTimeout(r, 900))
  expect(heard).not.toMatch(/audio\/d-/)
})
test('a recording that does not play can be skipped', async () => {
  await openApp('#/game', { settings: settings(), lessons: [passed('n5-l01')] })
  await screen.findByRole('heading', { level: 2 })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('x', 'NotSupportedError'))
  await userEvent.click(screen.getByRole('button', { name: /播放/ }))
  await userEvent.click(await screen.findByRole('button', { name: '跳过这题，不计分' }))
  await waitFor(() => expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1'))
})
test('kana learners play with kana, and nothing learned means nothing to play', async () => {
  const { view } = await openApp('#/game', { settings: settings({ kanaPassed: false }), lessons: [passed('kana-1')], cards: [newCard('k-3042', new Date())] })
  expect(await screen.findByRole('heading', { name: '配对' })).toBeVisible()
  expect(document.querySelectorAll('.match button')).toHaveLength(8)
  view.unmount()
  await openApp('#/game', { settings: settings({ kanaPassed: false }) })
  expect(await screen.findByText('先学一点新内容，再来闯关。')).toBeVisible()
})
test('the map: flowers on passed lessons, the daruma on the current one, the rest locked', async () => {
  await openApp('#/today', learned)
  const stops = within(await screen.findByRole('list', { name: '东京的路线' })).getAllByRole('listitem')
  expect(stops).toHaveLength(5)
  expect(within(stops[1]).getByRole('link', { name: /已通过/ })).toHaveAttribute('href', '#/lesson/n5-l02')
  expect(stops.filter(s => s.querySelector('.daruma'))).toEqual([stops[2]])
  expect(within(stops[2]).getByRole('link', { name: /正在学/ })).toHaveAttribute('aria-current', 'step')
  expect(within(stops[3]).queryByRole('link')).toBeNull()
  expect(within(stops[3]).getByRole('img', { name: /未解锁/ })).toBeVisible()
})
test('five passed lessons give a stamp, and other stations can be looked at', async () => {
  await openApp('#/album', { settings: settings(), lessons: [1, 2, 3, 4, 5].map(i => passed(`n5-l0${i}`)) })
  const pages = within(await screen.findByRole('list', { name: 'N5 的印章' })).getAllByRole('listitem')
  expect(pages).toHaveLength(10)
  expect(pages[0]).toHaveTextContent('东京盖好了')
  expect(pages[1]).toHaveTextContent('横滨正在走 0 / 5')
  await userEvent.click(within(pages[9]).getByRole('link'))
  expect(await screen.findByRole('heading', { name: '第 10 站：广岛' })).toBeVisible()
  expect(screen.getAllByRole('img', { name: /还没做好/ })).toHaveLength(5)
  await userEvent.click(screen.getByRole('link', { name: '回到达摩身边' }))
  expect(await screen.findByRole('heading', { name: '第 2 站：横滨' })).toBeVisible()
})
test('passing a test counts as a day studied', async () => {
  const { store } = await openApp('#/test/n5-l01', { settings: settings(), lessons: [{ lessonId: 'n5-l01', blocksDone: 4, passed: false, bestScore: null }] })
  for (const q of pack.lessons[0].test) {
    await userEvent.click((await screen.findAllByRole('button', { name: /^选项/ }))[q.answer])
    await next()
  }
  await waitFor(async () => expect((await store.snapshot(new Date())).log).toMatchObject([{ tests: 1 }]))
})
