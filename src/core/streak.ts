import { dayKey, type DayLog } from './today'

export interface Day { date: string; label: string; done: boolean; today: boolean; future: boolean }
const move = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

function studiedDays(log: DayLog[], now: Date): Set<string> {
  const days = new Set(log.filter(l => l.blocks || l.reviews || l.kana || l.games || l.tests).map(l => l.date))
  // 换时区后日期倒退一天：明天的记录就是今天学的
  if (days.has(dayKey(move(now, 1)))) days.add(dayKey(now))
  return days
}

/** 连续学习的天数。任意 7 天内可以漏一天，漏的那天不算进天数；今天还没学不算断。 */
export function streak(log: DayLog[], now: Date): number {
  const days = studiedDays(log, now)
  let count = days.has(dayKey(now)) ? 1 : 0
  let missed = -Infinity
  for (let back = 1; ; back++) {
    if (days.has(dayKey(move(now, -back)))) { count++; continue }
    if (back - missed < 7) return count
    missed = back
  }
}

/** 这个星期，星期一开始 */
export function week(log: DayLog[], now: Date): Day[] {
  const days = studiedDays(log, now), today = dayKey(now)
  const monday = move(now, -((now.getDay() + 6) % 7))
  return [...'一二三四五六日'].map((label, i) => {
    const date = dayKey(move(monday, i))
    return { date, label, done: days.has(date) && date <= today, today: date === today, future: date > today }
  })
}
