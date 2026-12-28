import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { supabase } from './lib/supabase.js'
import BottomNav from './components/BottomNav.jsx'
import MoodPicker from './components/MoodPicker.jsx'
import Login from './pages/Login.jsx'
import MyDiary from './pages/MyDiary.jsx'
import Write from './pages/Write.jsx'
import Read from './pages/Read.jsx'
import Trends from './pages/Trends.jsx'
import Records from './pages/Records.jsx'
import Feed from './pages/Feed.jsx'
import Profile from './pages/Profile.jsx'

const Soon = ({ title }) => (
  <p className="pt-20 text-center"><span className="block font-title text-3xl">{title}</span>Coming in the next step.</p>
)

export default function App() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [session, setSession] = useState(undefined)
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="p-10 text-center">Opening your diary… 🌙</p>
  if (!session) return <Login />

  return (
    <div className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-32">
      
      
      <main key={pathname} className="page-in">
        <Routes>
          <Route path="/" element={<MyDiary />} />
          <Route path="/records" element={<Records />} />
          <Route path="/trends" element={<Trends />} />
          <Route path="/write/:moodId" element={<Write />} />
          <Route path="/entry/:id" element={<Read />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {['/', '/feed', '/trends', '/profile'].includes(pathname) && <BottomNav onAdd={() => setPicking(true)} />}
      {picking && (
        <MoodPicker onClose={() => setPicking(false)} onPick={(m) => { setPicking(false); navigate('/write/' + m.id) }} />
      )}
    </div>
  )
}
