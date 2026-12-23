import { Icon } from './Icon'

const TABS = [['today', '今天', 'today'], ['courses', '课程', 'book'], ['mock', '模拟考', 'exam'], ['me', '我', 'me']] as const

export function TabBar({ current }: { current: string }) {
  return (
    <nav className="tabs" aria-label="主导航"><ul>
      {TABS.map(([to, label, icon]) => <li key={to}><a href={`#/${to}`} aria-current={current === to ? 'page' : undefined}><Icon name={icon} />{label}</a></li>)}
    </ul></nav>
  )
}
