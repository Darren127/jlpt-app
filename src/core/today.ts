import { DAILY_REVIEWS, dueCards, dueCount, type Card } from './srs'

export interface LessonState { lessonId: string; blocksDone: 0 | 1 | 2 | 3 | 4; bestScore: number | null; passed: boolean; /** 第一次通过的日子，写在印章旁边。以前的记录里没有。 */ passedAt?: string }
/** date 是当地日期 YYYY-MM-DD */
export interface DayLog { date: string; blocks: number; reviews: number; /** 五十音课数，和 N5 的新词分开算 */ kana?: number; /** 闯关的局数 */ games?: number; /** 做完的正式测验 */ tests?: number }
export type Minutes = 10 | 15 | 30

export const KANA_LESSONS = 10
export const BLOCKS: Record<Minutes, number> = { 10: 1, 15: 2, 30: 4 }

export interface PlanInput {
  cards: Card[]; lessonIds: string[]; kanaPassed: boolean
  states: LessonState[]; log: DayLog[]; minutes: Minutes; now: Date
}
export interface TodayPlan {
  reviewIds: string[]
  /** 'kana-1'…'kana-10'、'kana-test' 或课程编号；null 表示现有课程都学完了 */
  lessonId: string | null
  blocks: number
  testPending: boolean
  paused: 'backlog' | null
}

export function dayKey(d: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** 今天的记录。换时区或日期倒退一天时，明天日期的记录也算今天，避免重复发新词。 */
function todayLog(log: DayLog[], now: Date): Required<Pick<DayLog, 'date' | 'blocks' | 'reviews' | 'kana'>> {
  const today = dayKey(now)
  const tomorrow = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
  const rows = log.filter(l => l.date === today || l.date === tomorrow)
  return { date: today, blocks: Math.max(0, ...rows.map(r => r.blocks)), reviews: Math.max(0, ...rows.map(r => r.reviews)), kana: Math.max(0, ...rows.map(r => r.kana ?? 0)) }
}

export function planToday(i: PlanInput): TodayPlan {
  const done = todayLog(i.log, i.now)
  const reviewIds = dueCards(i.cards, i.now).slice(0, Math.max(0, DAILY_REVIEWS - done.reviews)).map(c => c.id)
  const paused = dueCount(i.cards, i.now) + done.reviews > DAILY_REVIEWS ? 'backlog' as const : null

  const order = i.kanaPassed ? i.lessonIds : Array.from({ length: KANA_LESSONS }, (_, n) => `kana-${n + 1}`)
  const state = (id: string) => i.states.find(s => s.lessonId === id)
  const lessonId = order.find(id => !state(id)?.passed) ?? (i.kanaPassed ? null : 'kana-test')
  if (lessonId === null) return { reviewIds, lessonId, blocks: 0, testPending: false, paused }
  if (lessonId === 'kana-test') return { reviewIds, lessonId, blocks: 0, testPending: true, paused }

  const left = 4 - (state(lessonId)?.blocksDone ?? 0)
  const budget = i.kanaPassed ? BLOCKS[i.minutes] - done.blocks : done.kana > 0 ? 0 : 4
  return { reviewIds, lessonId, blocks: paused ? 0 : Math.max(0, Math.min(left, budget)), testPending: left === 0, paused }
}
