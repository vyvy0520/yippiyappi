import { NavLink } from 'react-router'

const tabs = [
  { to: '/', icon: '🏡', label: 'Home' },
  { to: '/feed', icon: '💌', label: 'Feed' },
  { to: '/diary', icon: '📔', label: 'My Diary' },
  { to: '/profile', icon: '🌷', label: 'Profile' },
]

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md justify-around rounded-t-3xl bg-white px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] shadow-[0_-4px_20px] shadow-plum/10">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            'flex w-20 flex-col items-center rounded-2xl py-2 text-xs font-extrabold transition-colors ' +
            (isActive ? 'bg-lavender' : '')
          }
        >
          <span aria-hidden="true" className="text-xl">{tab.icon}</span>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
