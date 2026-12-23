import { expect, test } from 'vitest'
import { parseFurigana, plain } from '../src/core/furigana'

test('parses ruby', () => {
  expect(parseFurigana('{学生|がくせい}です')).toEqual([{ text: '学生', ruby: 'がくせい' }, { text: 'です' }])
  expect(plain('{学生|がくせい}です')).toBe('学生です')
})
test('parses the underlined part of a question', () => {
  expect(parseFurigana('{私|わたし}は_先生_です')).toEqual([
    { text: '私', ruby: 'わたし' }, { text: 'は' }, { text: '先生', mark: true }, { text: 'です' }])
})
test('rejects broken markup', () => {
  expect(() => parseFurigana('{学生|')).toThrow()
  expect(() => parseFurigana('学生}')).toThrow()
  expect(() => parseFurigana('a_b')).toThrow()
})
