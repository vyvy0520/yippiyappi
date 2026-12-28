import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { supabase } from './lib/supabase.js'
import MoodPicker from './components/MoodPicker.jsx'
import Login from './pages/Login.jsx'
import MyDiary from './pages/MyDiary.jsx'
import Write from './pages/Write.jsx'
import Read from './pages/Read.jsx'
import Feed from './pages/Feed.jsx'
import Profile from './pages/Profile.jsx'

const round = 'flex size-12 items-center justify-center rounded-full bg-white text-2xl shadow-lg shadow-plum/20'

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

  const home = pathname === '/'
  return (
    <div className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-32">
      {home && (
        <div className="mb-3 flex justify-end">
          <Link to="/profile" aria-label="Profile" className={round}>🌷</Link>
        </div>
      )}
      {(pathname === '/feed' || pathname === '/profile') && (
        <Link to="/" className="mb-3 inline-block font-extrabold">‹ Calendar</Link>
      )}
      <main key={pathname} className="page-in">
        <Routes>
          <Route path="/" element={<MyDiary />} />
          <Route path="/write/:moodId" element={<Write />} />
          <Route path="/entry/:id" element={<Read />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {home && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1.25rem)] mx-auto flex max-w-md justify-center px-5">
          <button type="button" aria-label="How's your day?" onClick={() => setPicking(true)}
            className="size-20 rounded-full bg-rose text-4xl text-white shadow-lg shadow-rose/40 active:scale-95">＋</button>
          <Link to="/feed" aria-label="Friend's feed" className={round + ' absolute right-5 bottom-3'}>💌</Link>
        </div>
      )}
      {picking && (
        <MoodPicker
          onClose={() => setPicking(false)}
          onPick={(mood) => {
            setPicking(false)
            navigate('/write/' + mood.id)
          }}
        />
      )}
    </div>
  )
}
