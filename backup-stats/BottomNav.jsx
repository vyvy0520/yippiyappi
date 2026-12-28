import { NavLink } from 'react-router'

const icons = {
  today: 'M5 3h10l4 4v14H5zM9 11h.01M15 11h.01M9 15q3 3 6 0',
  records: 'M6 3h12v18H6zM6 17h12M12 13l-3-3c-1-2 2-3 3-1 1-2 4-1 3 1z',
  trends: 'M4 4v16h16M7 15l4-5 3 3 5-7',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20c2-7 12-7 14 0',
}

function Tab({ to, icon, label }) {
  return (
    <NavLink to={to} end className={({ isActive }) => 'flex w-16 flex-col items-center gap-1 text-xs ' + (isActive ? 'text-white' : 'text-white/50')}>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icons[icon]} />
      </svg>
      {label}
    </NavLink>
  )
}

export default function BottomNav({ onAdd }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-md items-center justify-around rounded-t-3xl bg-[#2b2830] pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <Tab to="/" icon="today" label="Today" />
      <Tab to="/records" icon="records" label="Records" />
      <button type="button" aria-label="Add today’s mood" onClick={onAdd}
        className="-mt-10 size-16 rounded-full border-4 border-[#2b2830] bg-white text-3xl font-light text-[#2b2830] active:scale-95">＋</button>
      <Tab to="/trends" icon="trends" label="Trends" />
      <Tab to="/profile" icon="profile" label="Profile" />
    </nav>
  )
}
