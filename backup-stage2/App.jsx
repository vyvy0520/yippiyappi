import { Route, Routes, useLocation } from 'react-router'
import BottomNav from './components/BottomNav.jsx'
import Home from './pages/Home.jsx'
import Feed from './pages/Feed.jsx'
import MyDiary from './pages/MyDiary.jsx'
import Profile from './pages/Profile.jsx'

export default function App() {
  const { pathname } = useLocation()

  return (
    <div className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-32">
      <main key={pathname} className="page-in">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/diary" element={<MyDiary />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  )
}
