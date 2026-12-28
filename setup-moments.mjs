// New bottom bar, many moods a day, month view. Run: node setup-moments.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/App.jsx', 'src/components/BottomNav.jsx', 'src/pages/MyDiary.jsx', 'src/pages/Read.jsx', 'src/pages/Write.jsx', 'src/components/EntryMenu.jsx']
if (!paths.every((p) => fs.existsSync(p))) stop('Run setup-menu.mjs first, inside yippiyappi.')
if (fs.existsSync('backup-moments')) stop('Already set up. Nothing changed.')
let write = fs.readFileSync('src/pages/Write.jsx', 'utf8')
let menu = fs.readFileSync('src/components/EntryMenu.jsx', 'utf8')

function swap(text, from, to) {
  const found = typeof from === 'string' ? text.includes(from) : from.test(text)
  if (!found) stop('Your files look different from expected. Nothing changed.')
  return text.replace(from, to)
}

// Writing: add a new mood each time, or update the one you are editing
write = swap(write, 'const [params] = useSearchParams()', "const [params] = useSearchParams()\n  const editId = params.get('entry')")
write = swap(write, /const \{ data, error \} = await supabase\.from\('entries'\)\.select\('content, font, photos'\)[\s\S]*?\.maybeSingle\(\)/,
  () => "const { data, error } = editId\n          ? await supabase.from('entries').select('content, font, photos').eq('id', editId).single()\n          : { data: null }")
write = swap(write, '}, [today])', '}, [today, editId])')
write = swap(write, /await supabase\.from\('entries'\)\.upsert\(\s*(\{[^{}]*\}),\s*\{ onConflict: 'user_id,entry_date' \},?\s*\)/,
  (_, row) => `await (editId
        ? supabase.from('entries').update(${row}).eq('id', editId)
        : supabase.from('entries').insert(${row}))`)
menu = swap(menu, "'?date=' + entry.entry_date}", "'?date=' + entry.entry_date + '&entry=' + entry.id}")

const files = { 'src/pages/Write.jsx': write, 'src/components/EntryMenu.jsx': menu }

files['src/components/BottomNav.jsx'] = `import { NavLink } from 'react-router'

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
`

files['src/App.jsx'] = `import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { supabase } from './lib/supabase.js'
import BottomNav from './components/BottomNav.jsx'
import MoodPicker from './components/MoodPicker.jsx'
import Login from './pages/Login.jsx'
import MyDiary from './pages/MyDiary.jsx'
import Write from './pages/Write.jsx'
import Read from './pages/Read.jsx'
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
      {pathname === '/' && (
        <div className="mb-3 flex justify-end">
          <Link to="/feed" aria-label="Friend’s feed" className="text-2xl">✉️</Link>
        </div>
      )}
      {pathname === '/feed' && <Link to="/" className="mb-3 inline-block font-extrabold">‹ Calendar</Link>}
      <main key={pathname} className="page-in">
        <Routes>
          <Route path="/" element={<MyDiary />} />
          <Route path="/records" element={<Soon title="Records" />} />
          <Route path="/trends" element={<Soon title="Trends" />} />
          <Route path="/write/:moodId" element={<Write />} />
          <Route path="/entry/:id" element={<Read />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {['/', '/records', '/trends', '/profile'].includes(pathname) && <BottomNav onAdd={() => setPicking(true)} />}
      {picking && (
        <MoodPicker onClose={() => setPicking(false)} onPick={(m) => { setPicking(false); navigate('/write/' + m.id) }} />
      )}
    </div>
  )
}
`

files['src/pages/MyDiary.jsx'] = `import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { moods } from '../data/moods.js'
import MoodFace from '../components/MoodFace.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

const key = (date) => date.toLocaleDateString('en-CA')
const findMood = (id) => moods.find((m) => m.id === id)

export default function MyDiary() {
  const navigate = useNavigate()
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')
  const [bubble, setBubble] = useState('')
  const [picking, setPicking] = useState('')
  const year = month.getFullYear()
  const m = month.getMonth()
  const days = new Date(year, m + 1, 0).getDate()

  useEffect(() => {
    let current = true
    async function load() {
      setEntries(null)
      setError('')
      const { data: auth } = await supabase.auth.getSession()
      const { data, error } = await supabase.from('entries').select('id, mood, entry_date')
        .eq('user_id', auth.session.user.id)
        .gte('entry_date', key(new Date(year, m, 1)))
        .lte('entry_date', key(new Date(year, m, days)))
        .order('created_at')
      if (!current) return
      if (error) setError(error.message)
      else setEntries(data)
    }
    load()
    return () => { current = false }
  }, [year, m, days])

  function tap(date, list) {
    if (list.length > 1) return setBubble(bubble === date ? '' : date)
    setBubble('')
    if (list.length === 1) navigate('/entry/' + list[0].id)
    else if (date <= key(new Date())) setPicking(date)
  }
  const change = (step) => { setBubble(''); setMonth(new Date(year, m + step, 1)) }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => change(-1)} className="size-11 text-2xl">‹</button>
        <div className="text-center">
          <p>{year}</p>
          <h1 className="font-title text-3xl">{month.toLocaleDateString(undefined, { month: 'long' })}</h1>
        </div>
        <button type="button" aria-label="Next month" onClick={() => change(1)} className="size-11 text-2xl">›</button>
      </header>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="font-extrabold">{d}</span>)}
        {Array.from({ length: month.getDay() }, (_, i) => <span key={'blank' + i} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = key(new Date(year, m, i + 1))
          const list = (entries ?? []).filter((e) => e.entry_date === date)
          const column = (month.getDay() + i) % 7
          const side = column < 2 ? 'left-0' : column > 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'
          return (
            <div key={date} className="relative">
              <button type="button" disabled={!entries} onClick={() => tap(date, list)} aria-label={date + ', ' + list.length + ' moods'}
                className="flex aspect-square w-full items-center justify-center">
                {list.length ? <MoodFace mood={findMood(list.at(-1).mood)} className="w-full" />
                  : <span className="flex size-4/5 items-center justify-center rounded-full border-2 border-lavender">{i + 1}</span>}
              </button>
              {bubble === date && (
                <div className={'absolute bottom-full z-10 flex w-max max-w-48 flex-wrap justify-center gap-2 rounded-3xl bg-white p-3 shadow-xl shadow-plum/20 ' + side}>
                  {list.map((e) => (
                    <button key={e.id} type="button" aria-label={findMood(e.mood).label} onClick={() => navigate('/entry/' + e.id)}>
                      <MoodFace mood={findMood(e.mood)} className="w-12" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {error && <p role="alert" className="text-rose">Could not load: {error}</p>}
      {!entries && !error && <p className="text-center">Loading your days…</p>}
      {picking && <MoodPicker onClose={() => setPicking('')} onPick={(x) => navigate('/write/' + x.id + '?date=' + picking)} />}
    </div>
  )
}
`

files['src/pages/Read.jsx'] = `import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'
import EntryMenu from '../components/EntryMenu.jsx'

const grid = {
  backgroundImage: 'linear-gradient(#0000000d 1px, transparent 1px), linear-gradient(90deg, #0000000d 1px, transparent 1px)',
  backgroundSize: '24px 24px',
}

// Shows the whole month, oldest first, and jumps to the mood you tapped
export default function Read() {
  const { id } = useParams()
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    async function load() {
      try {
        const one = await supabase.from('entries').select('user_id, entry_date').eq('id', id).single()
        if (one.error) throw one.error
        const [y, m] = one.data.entry_date.split('-').map(Number)
        const last = new Date(y, m, 0).toLocaleDateString('en-CA')
        const { data, error } = await supabase.from('entries').select('*').eq('user_id', one.data.user_id)
          .gte('entry_date', last.slice(0, 8) + '01').lte('entry_date', last)
          .order('entry_date').order('created_at')
        if (error) throw error
        const pictures = await links(data.flatMap((e) => e.photos))
        const { data: auth } = await supabase.auth.getSession()
        if (current) setPosts(data.map((e) => ({ ...e, mine: e.user_id === auth.session.user.id, pictures: pictures.filter((p) => e.photos.includes(p.path)) })))
      } catch (e) {
        if (current) setError('Could not open this month: ' + e.message)
      }
    }
    load()
    return () => { current = false }
  }, [id])

  useEffect(() => {
    if (posts) document.getElementById(id)?.scrollIntoView()
  }, [posts, id])

  if (error) return <p role="alert">{error}</p>
  if (!posts) return <p className="text-center">Opening your days…</p>

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="font-extrabold">‹ Calendar</Link>
      {posts.map((entry) => {
        const mood = moods.find((x) => x.id === entry.mood)
        const date = new Date(entry.entry_date + 'T12:00')
        return (
          <section key={entry.id} id={entry.id} className="scroll-mt-4">
            <div className="flex h-11 justify-end">{entry.mine && <EntryMenu entry={entry} />}</div>
            <article style={grid} className="border-2 border-plum bg-[#f7f5ec] p-5">
              <div className="w-20 text-center font-extrabold">
                <p className="border-b-2 border-plum pb-1">{date.toLocaleDateString('en-US', { weekday: 'short' })}.</p>
                <p className="pt-1">{date.getMonth() + 1}.{date.getDate()}</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <MoodFace mood={mood} className="w-28" />
                <h2 className="text-2xl font-extrabold">{mood.label}</h2>
                <p className="text-xs">{new Date(entry.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
              </div>
              <p style={{ fontFamily: fonts[entry.font]?.family }} className="mt-5 text-lg break-words whitespace-pre-wrap">{entry.content}</p>
              <div className="mt-6 grid grid-cols-2 gap-5 px-2">
                {entry.pictures.map((p) => <Polaroid key={p.path} src={p.url} />)}
              </div>
            </article>
          </section>
        )
      })}
    </div>
  )
}
`

fs.mkdirSync('backup-moments')
for (const p of paths) fs.copyFileSync(p, 'backup-moments/' + p.split('/').pop())
for (const [p, code] of Object.entries(files)) fs.writeFileSync(p, code)
console.log('Done! Now run the SQL line from the chat in Supabase.')
