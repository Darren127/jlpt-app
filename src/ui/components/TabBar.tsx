import { Icon } from './Icon'

const TABS = [['today', '旅行', 'map'], ['album', '印章册', 'seal'], ['practice', '复习', 'retry'], ['me', '我', 'me']] as const

export function TabBar({ current }: { current: string }) {
  return (
    <nav className="tabs" aria-label="主导航"><ul>
      {TABS.map(([to, label, icon]) => <li key={to}><a href={`#/${to}`} aria-current={current === to ? 'page' : undefined}><Icon name={icon} />{label}</a></li>)}
    </ul></nav>
  )
}
