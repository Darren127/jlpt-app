import { mix, type Light } from '../art/light'
import { isDark } from '../art/pen'
import { useLight } from './Scenery'

export type LampState = 'lit' | 'now' | 'seen' | 'dim'

/** 纸灯用到的渐变。一页放一份就够。 */
export function LampInk() {
  const { L } = useLight(), off = L.tone('#EFE7D6'), stop = (o: number, c: string) => <stop key={o} offset={o} stopColor={c} />
  return <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs>
    <radialGradient id="lamp-lit" cx=".5" cy=".6" r=".75">{[stop(0, '#FFFDEB'), stop(.4, '#FFE796'), stop(1, '#FFAE45')]}</radialGradient>
    <radialGradient id="lamp-now" cx=".5" cy=".6" r=".8">{[stop(0, '#FFF6D2'), stop(.5, mix('#FFDF92', off, .35)), stop(1, mix('#E9A75A', off, .45))]}</radialGradient>
    <linearGradient id="lamp-seen" x1="0" y1="0" x2="0" y2="1">{[stop(0, mix(off, '#FFE7AC', .3)), stop(1, mix(off, '#FFD27C', .5))]}</linearGradient>
    <linearGradient id="lamp-dim" x1="0" y1="0" x2="0" y2="1">{[stop(0, off), stop(1, mix(off, L.tone('#8D8474'), .35))]}</linearGradient>
  </defs></svg>
}

/** 路边的纸灯（行灯）。通过一课，就亮一盏。底座在 (0, 0)。 */
export function Lamp({ n, state, L }: { n: number | string; state: LampState; L: Light }) {
  const wood = L.tone('#4A2F2A'), edge = L.tone('#2E1D1C'), paper = L.tone('#EFE7D6')
  const ink = state === 'lit' || state === 'now' ? '#6E2F0C' : isDark(paper) ? '#F1F5FF' : '#574F48'
  return <svg className={`lamp ${state}`} viewBox="-32 -88 64 92" aria-hidden="true">
    <ellipse cx="0" cy="0" rx="27" ry="4" fill={L.tone('#1D2A3C')} opacity=".32" />
    <path d="M-23 1L-19-7H19L23 1Z" fill={wood} />
    <path d="M-17-6L-19.500-63H19.500L17-6Z" fill={`url(#lamp-${state})`} />
    <path d="M-17.500-22H17.500M-18.500-47H18.500" stroke={edge} strokeOpacity=".22" strokeWidth="1.200" />
    <path d="M-17-6L-19.500-63M19.500-63L17-6" stroke={wood} strokeWidth="3.600" strokeLinecap="round" fill="none" />
    <path d="M-25-62H25L19-70H-19Z" fill={wood} /><path d="M-22-64.500H22" stroke={L.tone('#8A5A48')} strokeWidth="1.200" opacity=".8" />
    <path d="M-8-70Q0-84 8-70" fill="none" stroke={edge} strokeWidth="2.600" strokeLinecap="round" />
    {L.season === 'winter' && <path d="M-26-62Q-25-71-14-71.500Q-7-76 1-73.500Q11-77 17-71.500Q26-70 26-62Q20-64.500 14-62.500T1-63T-13-62.500T-26-62Z" fill={L.tone('#FFFFFF')} />}
    <text x="0" y="-27" textAnchor="middle" fill={ink}>{n}</text>
  </svg>
}
