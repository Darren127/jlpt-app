import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { AudioButton } from '../src/ui/components/AudioButton'
import { Ja, Mixed } from '../src/ui/components/Ja'

beforeEach(() => { vi.restoreAllMocks() })

test('Japanese text carries ruby and lang=ja', () => {
  const { container } = render(<Ja text="{学生|がくせい}です" furigana="always" />)
  expect(container.querySelector('[lang=ja] ruby rt')).toHaveTextContent('がくせい')
})
test('tap mode shows the reading only after a tap', async () => {
  const { container } = render(<Ja text="{学生|がくせい}です" furigana="tap" />)
  expect(container.querySelector('rt')).toHaveClass('hide')
  await userEvent.click(screen.getByRole('button', { name: '显示假名' }))
  expect(container.querySelector('rt')).not.toHaveClass('hide')
})
test('failed audio offers a retry', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('x', 'NotSupportedError'))
  const onFail = vi.fn()
  render(<AudioButton src="audio/x.mp3" label="听发音" onFail={onFail} />)
  await userEvent.click(screen.getByRole('button', { name: '听发音' }))
  expect(await screen.findByRole('button', { name: '播放失败，重试' })).toBeVisible()
  expect(onFail).toHaveBeenCalled()
  play.mockResolvedValue()
  await act(() => userEvent.click(screen.getByRole('button', { name: '播放失败，重试' })))
  expect(screen.queryByText('重试')).toBeNull()
})
test('Japanese inside a Chinese explanation is marked as Japanese', () => {
  const { container } = render(<Mixed text="「会社」读「かいしゃ」。你好：今日は休みです。" />)
  expect([...container.querySelectorAll('[lang=ja]')].map(e => e.textContent)).toEqual(['かいしゃ', '今日は休みです'])
})
