import type { Wish } from '../data/db'

/** 写在达摩肚子上的字 */
export const WISH_MARK: Record<Wish['kind'], string> = { exam: '合格', travel: '旅', friend: '縁', other: '夢' }
/** 可以选的愿望。other 自己写。 */
export const WISH_LIST: { kind: Wish['kind']; label: string; text: string }[] = [
  { kind: 'exam', label: '考过 JLPT', text: '从 N5 一路考到 N1' },
  { kind: 'travel', label: '去日本旅行', text: '去日本，自己点菜、问路、聊天' },
  { kind: 'friend', label: '听懂喜欢的人和歌', text: '不看字幕，听懂喜欢的歌、剧和人' },
]
