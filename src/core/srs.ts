import { createEmptyCard, fsrs, Rating, type Card as FsrsCard } from 'ts-fsrs'

export type Card = FsrsCard & { id: string }

export const DAILY_REVIEWS = 60
const DAY = 86_400_000
const scheduler = fsrs({ enable_short_term: false, enable_fuzz: false })

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** 学过的内容从第二天早上开始复习 */
export function newCard(id: string, now: Date): Card {
  const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return { ...createEmptyCard(due), id }
}

export function review(c: Card, remembered: boolean, now: Date): Card {
  // 手机日期被调回过去时，把上次复习当作刚刚发生
  const last_review = c.last_review && c.last_review > now ? now : c.last_review
  const { card } = scheduler.next({ ...c, last_review }, now, remembered ? Rating.Good : Rating.Again)
  const due = startOfDay(card.due)
  return { ...card, id: c.id, due: due > now ? due : new Date(+startOfDay(now) + DAY) }
}

/** 日期曾被调到很远的将来时，那时排的复习不可信，现在就复习。新卡片最多排在第二天。 */
const isDue = (c: Card, now: Date) =>
  c.due <= now || (c.last_review ? +c.last_review > +now + DAY : +c.due > +now + 2 * DAY)

export const dueCount = (cs: Card[], now: Date) => cs.filter(c => isDue(c, now)).length

export function dueCards(cs: Card[], now: Date): Card[] {
  const recall = (c: Card) => (c.last_review && c.last_review <= now ? scheduler.get_retrievability(c, now, false) : 0)
  return cs.filter(c => isDue(c, now))
    .map(c => ({ c, r: recall(c) }))
    .sort((a, b) => a.r - b.r)
    .slice(0, DAILY_REVIEWS)
    .map(x => x.c)
}
