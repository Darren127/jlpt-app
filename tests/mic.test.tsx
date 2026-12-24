import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { LIMIT_MS } from '../src/ui/pages/MicTrial'
import { openApp, settings } from './helpers'

let last: any
class Fake { constructor() { last = this } start = vi.fn(); stop = vi.fn(() => last.onend()); abort = vi.fn() }
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
const open = async () => { await openApp('#/mic', { settings: settings() }); return screen.findByRole('heading', { name: '发音试验' }) }
const begin = (n = 0) => fireEvent.click(screen.getAllByRole('button', { name: '开始说' })[n])
const result = (text: string) => { const r = Object.assign([{ transcript: text }], { isFinal: true }); act(() => last.onresult({ results: [r] })) }

test('shows what was heard and whether it matches', async () => {
  vi.stubGlobal('webkitSpeechRecognition', Fake)
  await open(); begin()
  expect(last.lang).toBe('ja-JP')
  result('図書館。')
  expect(await screen.findByText(/一致/)).toHaveTextContent('听到的是：図書館。 一致')
  begin(0)
  result('美容院')
  expect(await screen.findByText(/不一致/)).toHaveTextContent('美容院')
})
test('says why when recognition is refused or never answers', async () => {
  vi.stubGlobal('webkitSpeechRecognition', Fake)
  await open(); begin()
  act(() => { last.onerror({ error: 'not-allowed' }); last.onend() })
  expect(await screen.findByText(/没有麦克风或语音识别的权限/)).toBeVisible()
  vi.useFakeTimers(); begin()
  await act(() => vi.advanceTimersByTimeAsync(LIMIT_MS))
  expect(screen.getByText(/没有回应/)).toBeVisible()
  expect(last.abort).toHaveBeenCalled()
})
test('a browser without speech recognition can still try recording', async () => {
  await open()
  expect(screen.getByText(/没有语音识别。/)).toBeVisible()
  const b = screen.getAllByRole('button', { name: '开始说' })
  expect(b[0]).toBeDisabled(); expect(b[5]).toBeEnabled()
})
