/** 达摩旅行：每一站几课，走完一站得一枚印章。N5 从东京走到广岛。 */
export interface Station { id: string; zh: string; ja: string; ids: string[]; /** 课号 */ from: number; to: number; kana?: true }

const kana = (id: string, zh: string, ja: string, from: number, to: number): Station =>
  ({ id, zh, ja, from, to, kana: true, ids: Array.from({ length: to - from + 1 }, (_, i) => `kana-${from + i}`) })
const PER_STOP = 5
const CITIES = [['tokyo', '东京', '東京'], ['yokohama', '横滨', '横浜'], ['kamakura', '镰仓', '鎌倉'], ['hakone', '箱根', '箱根'], ['fuji', '富士山', '富士'],
  ['nagoya', '名古屋', '名古屋'], ['kyoto', '京都', '京都'], ['nara', '奈良', '奈良'], ['osaka', '大阪', '大阪'], ['hiroshima', '广岛', '広島']]

export const N5_STATIONS: Station[] = CITIES.map(([id, zh, ja], i) => {
  const from = i * PER_STOP + 1
  return { id, zh, ja, from, to: from + PER_STOP - 1, ids: Array.from({ length: PER_STOP }, (_, n) => `n5-l${String(from + n).padStart(2, '0')}`) }
})
export const STATIONS: Station[] = [kana('hiragana', '平假名村', 'ひらがな', 1, 6), kana('katakana', '片假名村', 'カタカナ', 7, 10), ...N5_STATIONS]

export const stationOf = (lessonId: string): Station | undefined => STATIONS.find(s => s.ids.includes(lessonId))
export const walked = (s: Station, passed: Set<string>) => s.ids.filter(id => passed.has(id)).length
export const stamped = (s: Station, passed: Set<string>) => walked(s, passed) === s.ids.length
/** 集满 N5 的十枚印章，愿望实现，达摩画上另一只眼 */
export const n5Done = (passed: Set<string>) => N5_STATIONS.every(s => stamped(s, passed))
/** 通过的课。直接考过五十音的人，两个村子都算走过。 */
export const passedSet = (lessons: { lessonId: string; passed: boolean }[], kanaPassed: boolean) =>
  new Set([...lessons.filter(l => l.passed).map(l => l.lessonId), ...(kanaPassed ? STATIONS.filter(s => s.kana).flatMap(s => s.ids) : [])])
