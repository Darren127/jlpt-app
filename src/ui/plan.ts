import { passedSet } from '../core/trip'
import { planToday } from '../core/today'
import type { Content } from './hooks'
import { useStore } from './store'

export function currentPlan(c: Content, snap: ReturnType<typeof useStore>['snap'], now = new Date()) {
  return planToday({
    cards: snap.cards, lessonIds: c.pack.lessons.map(l => l.id), kanaPassed: snap.settings.kanaPassed,
    states: snap.lessons, log: snap.log, minutes: snap.settings.minutes, now,
  })
}
export function usePassed(): Set<string> {
  const { snap } = useStore()
  return passedSet(snap.lessons, snap.settings.kanaPassed)
}

/** 刚通过的一课。回到地图时，那盏灯会当着你的面亮起来。 */
let lit: string | null = null
export const lightUp = (lessonId: string) => { lit = lessonId }
export const takeLit = () => { const id = lit; lit = null; return id }
