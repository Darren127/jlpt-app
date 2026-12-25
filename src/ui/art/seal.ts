import { rand } from './pen'

/** 朱印：实心的图案，像真的盖在纸上。W 是留白的地方。 */
const W = 'fill="var(--paper, #FCF7EA)"', w = 'stroke="var(--paper, #FCF7EA)" fill="none"'
const roof = (y: number, r: number, h = 9) => `<path d="M${60 - r} ${y}Q${60 - r * .45} ${y - 2} ${60 - r * .3} ${y - h}H${60 + r * .3}Q${60 + r * .45} ${y - 2} ${60 + r} ${y}L${60 + r - 3} ${y + 4}H${60 - r + 3}Z"/>`
const wall = (y: number, r: number, h: number, win = 3) => `<path d="M${60 - r} ${y}H${60 + r}V${y + h}H${60 - r}Z"/>${Array.from({ length: win }, (_, i) => `<path ${W} d="M${(60 - r + ((i + .5) * 2 * r) / win - 2).toFixed(1)} ${y + 1.5}h4v${h - 3}h-4z"/>`).join('')}`
const waves = (y: number, x0 = 22, x1 = 98) => { let d = `M${x0} ${y}`; for (let x = x0; x < x1; x += 9.5) d += 'q4.700-5 9.500 0'; return `<path d="${d}" fill="none" stroke-width="3"/>` }

const ART: Record<string, string> = {
  hiragana: `<path d="M60 17L95 62H25Z"/><path ${W} d="M52 41h16v5H52zM46 51h28v5H46z"/><path d="M35 64H85V82H35Z"/><path ${W} d="M42 68h9v8h-9zM69 68h9v8h-9zM55 67h10v15H55z"/><path d="M22 84H98" stroke-width="3"/>`,
  katakana: `<path d="M34 28Q34 18 44 18H76Q86 18 86 28V64Q86 70 80 70H40Q34 70 34 64Z"/><path ${W} d="M40 29h17v15H40zM63 29h17v15H63zM52 21.500h16v3.500H52zM34 50h52v2.800H34z"/><circle ${W} cx="44" cy="61" r="3.400"/><circle ${W} cx="76" cy="61" r="3.400"/><path d="M42 72L32 84M78 72L88 84M39 77H81" stroke-width="3.400"/>`,
  tokyo: `<path d="M24 62h11v22H24zM37 70h7v14h-7zM86 58h10v26H86zM77 71h7v13h-7z"/><path d="M59 12h2l1.500 16 3.500 14 5 16 12 26H71Q60 66 49 84H37l12-26 5-16 3.500-14z"/><path ${w} stroke-width="1.800" d="M55 40H65M50 56H70M56 46L66 54M64 46L54 54M50 62L66 74M70 62L54 74"/>`,
  yokohama: `<circle cx="60" cy="44" r="25" fill="none" stroke-width="3.600"/>${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, x = (60 + 25 * Math.cos(a)).toFixed(1), y = (44 + 25 * Math.sin(a)).toFixed(1); return `<path d="M60 44L${x} ${y}" stroke-width="1.800"/><circle cx="${x}" cy="${y}" r="5.200"/>` }).join('')}<circle cx="60" cy="44" r="6"/><path d="M59 46L46 80M61 46L74 80" stroke-width="4"/>${waves(84)}`,
  kamakura: `<path d="M60 14q6.500 0 7 6.500 6.500 4 6.500 13 0 8-5 12 15 4 19.500 19 8 3.500 8 11 0 7.500-9 7.500H33q-9 0-9-7.500 0-7.500 8-11 4.500-15 19.500-19-5-4-5-12 0-9 6.500-13 .5-6.500 7-6.500z"/><path ${w} stroke-width="1.900" stroke-linecap="round" d="M50 34q3.500 2.400 7 0M63 34q3.500 2.400 7 0M57 41q3 1.800 6 0M52 48q8 6 16 0M40 62q8 10 20 10t20-10M48 76q12-6 24 0M52 22q8-4 16 0"/>`,
  hakone: `<path d="M24 58Q24 84 60 84T96 58H86Q84 74 60 74T34 58Z"/><path d="M43 62q-9-11 0-22t0-22q14 11 5 22t3 22zM59 62q-9-11 0-22t0-24q14 13 5 24t3 22zM75 62q-9-11 0-22t0-22q14 11 5 22t3 22z"/>`,
  fuji: `<circle cx="86" cy="30" r="8.500"/><path d="M18 84C40 76 48 42 53 26H67C72 42 80 76 102 84Z"/><path ${W} d="M54.500 29H65.500C67.500 36 69.500 42 72.500 49L66 44.500 60.500 53 55 45 47.500 50C50.500 43 52.500 36 54.500 29Z"/><path ${w} stroke-width="3" stroke-linecap="round" d="M24 70H52M60 70H84M44 77H72"/>`,
  nagoya: `<path d="M46 14l3 8-4-1zM74 14l-3 8 4-1z"/>${roof(28, 20, 9)}${wall(32, 13, 8, 3)}${roof(46, 28, 8)}${wall(50, 20, 9, 4)}${roof(66, 36, 9)}${wall(70, 28, 8, 5)}<path d="M28 78H92L97 86H23Z"/>`,
  kyoto: `<path d="M58.500 10h3v14h-3z"/>${[[30, 17], [42, 20], [54, 23], [66, 26], [79, 30]].map(([y, r]) => roof(y, r, 6) + wall(y + 4, r * .52, 5, 3)).join('')}<path d="M34 88H86" stroke-width="3"/>`,
  nara: `<path d="M50 42C38 40 34 28 37 14M36 30L25 23M39 21L31 14M70 42C82 40 86 28 83 14M84 30L95 23M81 21L89 14" fill="none" stroke-width="4.600" stroke-linecap="round"/><path d="M46 50Q32 52 26 42 40 38 48 44ZM74 50Q88 52 94 42 80 38 72 44Z"/><path d="M60 86Q44 74 44 54 44 41 60 41T76 54Q76 74 60 86Z"/><circle ${W} cx="52" cy="57" r="2.800"/><circle ${W} cx="68" cy="57" r="2.800"/><path ${W} d="M54 72h12l-6 6zM58.500 45h3v5h-3z"/>`,
  osaka: `<path d="M72 40L86 14" stroke-width="3"/><path d="M86 14l12 4-14 7z"/><circle cx="40" cy="51" r="13"/><circle cx="80" cy="51" r="13"/><circle cx="60" cy="48" r="14.500" stroke="var(--paper, #FCF7EA)" stroke-width="2.600"/><path ${w} stroke-width="2.200" stroke-linecap="round" d="M52 41q4 5 8 0t8 0M31 48q4 4 8 0t7 0M75 48q4 4 8 0t6 0"/><path d="M22 62H98L88 84H32Z"/><path ${w} stroke-width="2" d="M30 69H90"/>`,
  hiroshima: `<path d="M20 22Q60 32 100 22L97 33Q60 42 23 33Z"/><path d="M32 44H88V50H32Z"/><path d="M41 36L38 76H47L48 36ZM79 36L82 76H73L72 36Z"/><path d="M28 54h5v22h-5zM87 54h5v22h-5zM26 62h20v3.500H26zM74 62h20v3.500H74z"/><path ${W} d="M57 39h6v9h-6z"/>${waves(80)}${waves(87, 31.500, 88)}`,
}

const SIZE: Record<string, number> = { nara: .75, hiroshima: .77, osaka: .8 }
const r = rand(12)
/** 墨没沾匀的小缺口 */
const GAPS = Array.from({ length: 46 }, () => `<circle cx="${(r() * 120).toFixed(1)}" cy="${(r() * 120).toFixed(1)}" r="${(.3 + r() * r() * 1.500).toFixed(1)}"/>`).join('') + '<path d="M14 40l9-7M92 104l8-9M101 52l5 9" stroke="#000" stroke-width=".9"/>'

export const seal = (id: string, ja: string, c: string) => `<defs><mask id="ink-${id}"><rect width="120" height="120" fill="#fff"/><g fill="#000">${GAPS}</g></mask></defs>
<g mask="url(#ink-${id})" fill="${c}" stroke="none"><circle cx="60" cy="60" r="55.500" fill="none" stroke="${c}" stroke-width="5"/><circle cx="60" cy="60" r="50" fill="none" stroke="${c}" stroke-width="1.300"/>
<g transform="translate(${(60 - 60 * (SIZE[id] ?? .84)).toFixed(1)} ${(76 - 86 * (SIZE[id] ?? .84)).toFixed(1)}) scale(${SIZE[id] ?? .84})" stroke="${c}" stroke-width="0" stroke-linejoin="round">${ART[id]}</g>
<text x="60" y="98" text-anchor="middle" font-size="${ja.length > 3 ? 17 : 21}" font-family="var(--font-brush)" lang="ja">${ja}</text></g>`
