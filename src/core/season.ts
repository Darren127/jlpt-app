/** 日本的季节：3–5 月是春天，依次类推 */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export const seasonOf = (d: Date): Season => (['winter', 'spring', 'summer', 'autumn'] as const)[Math.floor(((d.getMonth() + 1) % 12) / 3)]
