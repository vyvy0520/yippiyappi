// Records page. Run in your project folder: node setup-records.mjs
import fs from 'node:fs'

const app = fs.existsSync('src/App.jsx') ? fs.readFileSync('src/App.jsx', 'utf8') : ''
const route = '<Route path="/records" element={<Soon title="Records" />} />'
if (!app.includes(route)) {
  console.log('Run setup-moments.mjs first (or Records is already set up). Nothing changed.')
  process.exit(1)
}

const page = `import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { moods } from '../data/moods.js'
import MoodFace from '../components/MoodFace.jsx'

const key = (d) => d.toLocaleDateString('en-CA')
const find = (id) => moods.find((m) => m.id === id)

export default function Records() {
  const [view, setView] = useState('week')
  const [offset, setOffset] = useState(0)
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')

  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth()
  const sunday = now.getDate() - now.getDay() + offset * 7
  const first = view === 'week' ? new Date(y, m, sunday) : new Date(y, m + offset, 1)
  const last = view === 'week' ? new Date(y, m, sunday + 6) : new Date(y, m + offset + 1, 0)
  const from = key(first), to = key(last)

  useEffect(() => {
    let current = true
    async function load() {
      setEntries(null)
      setError('')
      const { data: auth } = await supabase.auth.getSession()
      const { data, error } = await supabase.from('entries').select('id, mood, content, entry_date, created_at')
        .eq('user_id', auth.session.user.id).gte('entry_date', from).lte('entry_date', to)
        .order('entry_date').order('created_at')
      if (!current) return
      if (error) setError(error.message)
      else setEntries(data)
    }
    load()
    return () => { current = false }
  }, [from, to])

  const short = { month: 'short', day: 'numeric' }
  const title = view === 'week'
    ? first.toLocaleDateString(undefined, short) + ' – ' + last.toLocaleDateString(undefined, short)
    : first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-center font-title text-3xl">Records</h1>
      <div className="flex justify-center gap-2">
        {[['week', 'Weekly list'], ['month', 'Calendar']].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => { setView(id); setOffset(0) }}
            className={'rounded-full px-4 py-2 ' + (view === id ? 'bg-lavender font-extrabold' : 'bg-white')}>{label}</button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Earlier" onClick={() => setOffset(offset - 1)} className="size-10 text-2xl">‹</button>
        <p className="font-extrabold">{title}</p>
        <button type="button" aria-label="Later" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} className="size-10 text-2xl disabled:opacity-20">›</button>
      </div>
      {error && <p role="alert">Could not load: {error}</p>}
      {!entries && !error && <p className="text-center">Loading…</p>}

      {entries && view === 'week' && entries.map((e) => (
        <Link key={e.id} to={'/entry/' + e.id} className="flex items-center gap-3 rounded-2xl bg-white p-3">
          <MoodFace mood={find(e.mood)} className="w-12 shrink-0" />
          <div className="min-w-0">
            <p className="font-extrabold">{find(e.mood).label}</p>
            <p className="text-xs">
              {new Date(e.entry_date + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', ...short })}
              {' · '}{new Date(e.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </p>
            <p className="truncate text-sm">{e.content}</p>
          </div>
        </Link>
      ))}

      {entries && view === 'month' && (
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d}>{d}</span>)}
          {Array.from({ length: first.getDay() }, (_, i) => <span key={'blank' + i} />)}
          {Array.from({ length: last.getDate() }, (_, i) => {
            const date = key(new Date(first.getFullYear(), first.getMonth(), i + 1))
            const list = entries.filter((e) => e.entry_date === date)
            // A day with several moods is split into stripes
            const stripes = list.map((e, n) => find(e.mood).color + ' ' + (n / list.length) * 100 + '% ' + ((n + 1) / list.length) * 100 + '%')
            const box = 'flex aspect-square items-center justify-center rounded-lg '
            return list.length
              ? <Link key={date} to={'/entry/' + list.at(-1).id} className={box + 'font-extrabold'} style={{ background: 'linear-gradient(90deg, ' + stripes.join(', ') + ')' }}>{i + 1}</Link>
              : <span key={date} className={box + 'bg-white'}>{i + 1}</span>
          })}
        </div>
      )}

      {entries?.length === 0 && <p className="text-center">No moods logged here yet.</p>}
      {entries?.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          {moods.map((mood) => {
            const n = entries.filter((e) => e.mood === mood.id).length
            return n > 0 && <span key={mood.id} style={{ background: mood.color }} className="rounded-full px-3 py-1">{mood.emoji} {mood.label} {n}</span>
          })}
        </div>
      )}
    </div>
  )
}
`

fs.writeFileSync('src/pages/Records.jsx', page)
fs.writeFileSync('src/App.jsx', app
  .replace("import Feed from", "import Records from './pages/Records.jsx'\nimport Feed from")
  .replace(route, '<Route path="/records" element={<Records />} />'))
console.log('Done! Open the Records tab.')
