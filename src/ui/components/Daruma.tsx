import { useId } from 'react'
import { BRUSH } from '../art/brush'

export type Mood = 'calm' | 'happy' | 'smile' | 'cheer' | 'party' | 'sleepy' | 'wow'
export type Wear = 'scarf' | 'santa' | 'mikan' | 'petal' | 'straw' | 'leaf' | 'nightcap' | 'towel' | 'headband'

// 眉毛像毛笔一笔写成：中间粗，两头尖
const BROW = {
  calm: 'M17 38C22 24 38 19 55 32C46 28 33 29 27 37C24 41 18 42 17 38Z',
  up: 'M17 31C22 16 39 12 54 24C45 20 33 21 27 30C24 34 18 35 17 31Z',
  soft: 'M19 33C27 22 42 22 55 35C45 31 34 30 28 35C24 38 19 37 19 33Z',
  low: 'M18 36C26 29 42 30 53 37C44 36 34 35 28 38C24 40 19 40 18 36Z',
}
const FACE: Record<Mood, { brow: keyof typeof BROW; mouth: string; open?: true; eyes?: 'shut' | 'down' | 'wide' }> = {
  calm: { brow: 'calm', mouth: 'M48 79Q60 88 72 79' },
  happy: { brow: 'up', mouth: 'M44 76Q60 94 76 76' },
  smile: { brow: 'up', mouth: 'M43 75H77Q74 92 60 92T43 75Z', open: true, eyes: 'shut' },
  cheer: { brow: 'soft', mouth: 'M50 81Q60 87 70 81' },
  party: { brow: 'up', mouth: 'M42 74H78Q75 94 60 94T42 74Z', open: true },
  sleepy: { brow: 'low', mouth: 'M55 83a5 4.500 0 1 0 10 0a5 4.500 0 1 0-10 0Z', open: true, eyes: 'down' },
  wow: { brow: 'up', mouth: 'M53 82a7 8 0 1 0 14 0a7 8 0 1 0-14 0Z', open: true, eyes: 'wide' },
}

const HATS: Record<Wear, string> = {
  scarf: '<path d="M88 100Q99 104 101 124Q92 129 84 124Q86 110 80 104Z" fill="#1F6F78"/><path d="M85 114Q93 117 101 114L101.500 119Q93 122 84.500 119Z" fill="#F7EBD3"/><path d="M8 82Q60 112 112 82L115 95Q60 128 5 95Z" fill="#2A8791"/><path d="M27 91L22 105L30 109L35 95ZM52 97L49.500 112L59 113L60 98ZM80 95L81 110L90 107L87 92.500Z" fill="#F7EBD3"/><path d="M8 82Q60 112 112 82L112.500 85Q60 115 7.500 85Z" fill="#fff" opacity=".25"/>',
  santa: '<path d="M22 20Q34-16 74-15Q100-13 106 10Q96 2 86 4Q96 12 97 22Z" fill="#C5281C"/><path d="M40-1Q58-10 80-6Q92-3 100 4Q88-14 70-14Q48-13 40-1Z" fill="#E8503F" opacity=".7"/><rect x="14" y="13" width="90" height="15" rx="7.500" fill="#fff"/><circle cx="106" cy="12" r="8.500" fill="#fff"/><path d="M18 24Q60 30 100 24Q98 28 94 28H22Q18 28 18 24Z" fill="#C9D8E8" opacity=".8"/>',
  mikan: '<ellipse cx="60" cy="-3" rx="21" ry="16" fill="#F6962A"/><path d="M42-8Q50-18 62-18" fill="none" stroke="#FFD08A" stroke-width="3.500" stroke-linecap="round"/><path d="M60-17Q58-22 60-25" fill="none" stroke="#5E4336" stroke-width="3" stroke-linecap="round"/><path d="M61-21Q74-33 86-24Q76-14 61-21Z" fill="#3C9560"/><path d="M61-21Q73-24 86-24" stroke="#24744A" stroke-width="1.500" fill="none"/>',
  petal: '<g transform="translate(88 12) rotate(18)"><g fill="#F9BFD0" stroke="#EE8FAE" stroke-width="1"><path id="p" d="M0-1Q-8-9-4-16L0-13.500L4-16Q8-9 0-1Z"/><path d="M0-1Q-8-9-4-16L0-13.500L4-16Q8-9 0-1Z" transform="rotate(72)"/><path d="M0-1Q-8-9-4-16L0-13.500L4-16Q8-9 0-1Z" transform="rotate(144)"/><path d="M0-1Q-8-9-4-16L0-13.500L4-16Q8-9 0-1Z" transform="rotate(216)"/><path d="M0-1Q-8-9-4-16L0-13.500L4-16Q8-9 0-1Z" transform="rotate(288)"/></g><circle r="3" fill="#F2B84B"/></g>',
  straw: '<ellipse cx="60" cy="16" rx="62" ry="11" fill="#D9A94E"/><path d="M26 14Q26-17 60-17T94 14Q60 22 26 14Z" fill="#F0C871"/><path d="M26 11Q60 21 94 11L94 3Q60 13 26 3Z" fill="#1F5E8F"/><path d="M34-2Q42-13 56-14" fill="none" stroke="#FFE7AE" stroke-width="3" stroke-linecap="round"/><path d="M2 17Q60 32 118 17" fill="none" stroke="#B9863A" stroke-width="1.600" opacity=".7"/>',
  leaf: '<g transform="translate(70 0) rotate(14)"><path d="M0-24L5-14L14-18L11-8L22-6L13 0L16 8L5 5L1 12L-3 5L-14 8L-11 0L-20-6L-9-8L-12-18L-4-14Z" fill="#E2602C"/><path d="M0-22L1 20M1-2L15-6M1-2L-13-6M0-8L8-15M0-8L-7-15" stroke="#A93A17" stroke-width="1.400" fill="none" stroke-linecap="round"/></g>',
  nightcap: '<path d="M20 22Q30-12 66-14Q104-14 112 26Q113 33 108 34Q104 16 92 14L98 22Z" fill="#33508F"/><path d="M36 4Q48-9 68-10" fill="none" stroke="#6F8FD0" stroke-width="3" stroke-linecap="round"/><rect x="13" y="14" width="90" height="13" rx="6.500" fill="#EAF0FB"/><circle cx="109" cy="37" r="7.500" fill="#FFE08A"/><path d="M52-2l1.700 3.600 3.900.5-2.900 2.700.8 3.900-3.500-2-3.500 2 .8-3.900-2.900-2.700 3.900-.5zM78 0l1.400 2.900 3.200.4-2.400 2.200.7 3.200-2.900-1.600-2.900 1.600.7-3.200-2.400-2.200 3.200-.4z" fill="#FFE08A"/>',
  towel: '<path d="M30 8Q31-5 44-6H78Q91-5 91 8Q60 16 30 8Z" fill="#fff"/><path d="M30 8Q60 16 91 8Q92 2 88-2Q60 6 33-2Q30 2 30 8Z" fill="#DCE8F4"/><path d="M40-5.500Q39 2 40 9.500M46-6Q45 3 46 10.500" stroke="#4F8FC9" stroke-width="2.600" fill="none"/>',
  headband: '<path d="M99 20Q116 14 120 4Q123 16 111 24Q122 26 124 36Q110 36 100 28Z" fill="#F3F6FA" stroke="#C6D2E0" stroke-width="1"/><path d="M10 33Q60 4 110 33L112 45Q60 16 8 45Z" fill="#fff"/><path d="M8 45Q60 16 112 45L112 42Q60 13 8.500 42Z" fill="#C6D2E0"/><circle cx="60" cy="23.500" r="6.500" fill="#D3301F"/>',
}

interface Props {
  mood?: Mood; done?: boolean; size?: number; wear?: Wear | null
  /** 还没许愿：两只眼都是空的 */
  blind?: boolean
  /** 肚子上的字，只在画得大的时候看得见 */
  belly?: string
}

/**
 * 陪练的达摩。达摩的习俗是许愿时画一只眼，实现了再画另一只：
 * 这里的愿望是走完 N5，所以平时只有一只眼。
 * 旁边一定有文字说同样的意思，读屏软件不用读它。
 */
export function Daruma({ mood = 'calm', done, size = 72, wear, blind, belly }: Props) {
  const id = useId().replace(/:/g, '')
  const f = FACE[mood], ink = '#1C1A22', hat = wear && HATS[wear]
  const eye = (cx: number, full: boolean) => f.eyes === 'shut'
    ? <path key={cx} d={`M${cx - 14} 60Q${cx} 42 ${cx + 14} 60`} fill="none" stroke={ink} strokeWidth={6.5} strokeLinecap="round" />
    : f.eyes === 'down' ? <path key={cx} d={`M${cx - 13} 56Q${cx} 66 ${cx + 13} 56`} fill="none" stroke={ink} strokeWidth={5.5} strokeLinecap="round" />
      : <g key={cx} className="eye">
        <circle cx={cx} cy={56} r={f.eyes === 'wide' ? 17 : 15.5} fill="#fff" stroke={ink} strokeWidth={4} />
        {full ? <g className="pupil"><circle cx={cx} cy={56} r={11.5} fill={ink} /><circle cx={cx - 3.8} cy={51.5} r={4} fill="#fff" /><circle cx={cx + 4.4} cy={60.500} r={1.9} fill="#fff" opacity={.85} /></g>
          : <circle cx={cx} cy={56} r={9.5} fill="#EDE6DA" opacity={.55} />}
      </g>
  return (
    <svg className={`daruma ${mood}`} viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}b`} cx=".36" cy=".22" r=".92"><stop offset="0" stopColor="#FF7A54" /><stop offset=".34" stopColor="#E5442C" /><stop offset=".74" stopColor="#BE2618" /><stop offset="1" stopColor="#8C1510" /></radialGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFBF2" /><stop offset=".7" stopColor="#FDF1DC" /><stop offset="1" stopColor="#F0D9B8" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFE9A3" /><stop offset="1" stopColor="#E0A235" /></linearGradient>
      </defs>
      <g className="shell">
        <path d="M60 3C98 3 117 34 117 66C117 98 95 117 60 117C25 117 3 98 3 66C3 34 22 3 60 3Z" fill={`url(#${id}b)`} />
        <path d="M109 42C124 80 101 112 62 115.500C98 107 111 78 109 42Z" fill="#FF9A76" opacity=".34" />
        <path d="M22 30Q34 12 56 9" fill="none" stroke="#FFC2A8" strokeWidth="5" strokeLinecap="round" opacity=".75" />
        <g fill="none" stroke={`url(#${id}g)`} strokeWidth="2.600" strokeLinecap="round"><path d="M10 78Q16 102 40 111M17 76Q23 96 42 104" /><path d="M110 78Q104 102 80 111M103 76Q97 96 78 104" /></g>
        {belly ? <g transform={`translate(${60 - belly.length * 9} 94) scale(.18)`} fill={`url(#${id}g)`}>{[...belly].map((c, i) => <path key={i} d={BRUSH[c]} transform={`translate(${i * 100} 0)`} />)}</g>
          : <path d="M48 107Q60 111 72 107" fill="none" stroke={`url(#${id}g)`} strokeWidth="3.400" strokeLinecap="round" />}
      </g>
      <g transform="translate(9.600 9) scale(.84)">
        <path d="M60 27C71 13 108 16 108 51C108 79 88 95 60 95C32 95 12 79 12 51C12 16 49 13 60 27Z" fill={`url(#${id}f)`} stroke="#7E1410" strokeWidth="1.600" strokeOpacity=".5" />
        <path d="M60 30C72 17 104 20 106 47C100 26 74 24 60 36C46 24 20 26 14 47C16 20 48 17 60 30Z" fill="#B98B5E" opacity=".28" />
        <g fill="#FF8D78" opacity=".5"><ellipse cx="24" cy="70" rx="8.500" ry="5.500" /><ellipse cx="96" cy="70" rx="8.500" ry="5.500" /></g>
        <g className="brows" fill={ink}><path d={BROW[f.brow]} /><path d={BROW[f.brow]} transform="translate(120 0) scale(-1 1)" /></g>
        {eye(39, !!done)}{eye(81, !blind)}
        {f.open ? <><path d={f.mouth} fill="#7A1712" stroke={ink} strokeWidth="3.400" strokeLinejoin="round" />{mood !== 'sleepy' && mood !== 'wow' && <path d="M50 88Q60 82 70 88Q66 92.500 60 92.500T50 88Z" fill="#F47B6B" />}</>
          : <path d={f.mouth} fill="none" stroke={ink} strokeWidth="4.600" strokeLinecap="round" />}
        <path d="M57.500 69Q60 71.500 62.500 69" fill="none" stroke="#C08A5E" strokeWidth="2.200" strokeLinecap="round" />
      </g>
      {hat && <g className="wear" dangerouslySetInnerHTML={{ __html: hat }} />}
    </svg>
  )
}
