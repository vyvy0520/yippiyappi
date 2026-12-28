// Trends page. Run in your project folder: node setup-trends.mjs
import fs from 'node:fs'

const app = fs.existsSync('src/App.jsx') ? fs.readFileSync('src/App.jsx', 'utf8') : ''
const route = '<Route path="/trends" element={<Soon title="Trends" />} />'
if (!app.includes(route)) {
  console.log('Run setup-moments.mjs first (or Trends is already set up). Nothing changed.')
  process.exit(1)
}

const page = `import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { moods } from '../data/moods.js'
import MoodFace from '../components/MoodFace.jsx'
import Card from '../components/Card.jsx'

// How bright each mood counts, from 1 (hard day) to 5 (great day)
const score = { happy: 5, loved: 5, calm: 4, okay: 3, tired: 2, anxious: 2, sad: 1, angry: 1 }
const colors = ['#f26d6d', '#ffa45c', '#ffd25e', '#b7db7a', '#63bd7a']
const levels = ['happy', 'calm', 'okay', 'tired', 'angry']
const key = (d) => d.toLocaleDateString('en-CA')
const average = (list) => list.reduce((sum, e) => sum + score[e.mood], 0) / list.length
const color = (v) => colors[Math.round(v) - 1]

function Tabs({ options, value, onChange }) {
  return (
    <div className="mb-3 flex justify-center gap-1">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}
          className={'rounded-full px-3 py-1 text-sm capitalize ' + (value === o ? 'bg-lavender font-extrabold' : '')}>{o}</button>
      ))}
    </div>
  )
}

// Draws values from 1 to 5 as bars, a line or dots
function Chart({ items, type }) {
  const step = 300 / items.length
  const points = items.map((item, i) => ({ ...item, x: step * i + step / 2, y: 110 - (item.value - 1) * 25 }))
  const filled = points.filter((p) => p.value)
  return (
    <div className="flex gap-2">
      <div className="flex flex-col justify-between pb-4">
        {levels.map((id) => <MoodFace key={id} mood={moods.find((m) => m.id === id)} className="w-5" />)}
      </div>
      <svg viewBox="0 0 300 135" className="min-w-0 flex-1">
        {type === 'line' && <polyline fill="none" stroke="#63bd7a" strokeWidth="2" points={filled.map((p) => p.x + ',' + p.y).join(' ')} />}
        {filled.map((p) => type === 'bar'
          ? <rect key={p.x} x={p.x - step * 0.3} y={p.y} width={step * 0.6} height={120 - p.y} rx={step * 0.25} fill={color(p.value)} />
          : <circle key={p.x} cx={p.x} cy={p.y} r={Math.min(7, step * 0.35)} fill={color(p.value)} />)}
        {points.map((p, i) => (items.length < 13 || i % 5 === 0) && <text key={p.x} x={p.x} y="133" textAnchor="middle" fontSize="9" fill="currentColor">{p.label}</text>)}
      </svg>
    </div>
  )
}

function Counts({ list, type }) {
  const data = moods.map((m) => ({ ...m, n: list.filter((e) => e.mood === m.id).length }))
  const total = list.length || 1
  const max = Math.max(1, ...data.map((d) => d.n))
  let used = 0
  const spoke = (i, r) => [100 + r * Math.sin(i * Math.PI / 4), 100 - r * Math.cos(i * Math.PI / 4)]
  return (
    <>
      <svg viewBox="0 0 200 200" className="mx-auto w-56">
        {type === 'gauge' && data.map((d) => {
          const length = (d.n / total) * 100
          used += length
          return <path key={d.id} d="M20 130a80 80 0 0 1 160 0" fill="none" stroke={d.color} strokeWidth="26" pathLength="100" strokeDasharray={'0 ' + (used - length) + ' ' + length + ' 100'} />
        })}
        {type === 'radar' && (
          <>
            {[40, 80].map((r) => <polygon key={r} fill="none" stroke="#e4d9fb" points={data.map((_, i) => spoke(i, r).join(',')).join(' ')} />)}
            <polygon fill="#b7db7a88" stroke="#63bd7a" points={data.map((d, i) => spoke(i, (d.n / max) * 80).join(',')).join(' ')} />
            {data.map((d, i) => <text key={d.id} x={spoke(i, 92)[0]} y={spoke(i, 92)[1] + 4} textAnchor="middle" fontSize="12">{d.emoji}</text>)}
          </>
        )}
        {type === 'rings' && data.map((d, i) => d.n > 0 && (
          <circle key={d.id} cx="100" cy="100" r={92 - i * 9} fill="none" stroke={d.color} strokeWidth="7" strokeLinecap="round" transform="rotate(-90 100 100)" pathLength="100" strokeDasharray={(d.n / max) * 75 + ' 100'} />
        ))}
        <text x="100" y={type === 'gauge' ? 125 : 106} textAnchor="middle" fontSize="20" fontWeight="800" fill="currentColor">{list.length}</text>
      </svg>
      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        {data.map((d) => <div key={d.id}><MoodFace mood={d} className="mx-auto w-9" />{d.label} {d.n}</div>)}
      </div>
    </>
  )
}

export default function Trends() {
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('week')
  const [offset, setOffset] = useState(0)
  const [chart, setChart] = useState('bar')
  const [count, setCount] = useState('gauge')

  useEffect(() => {
    let current = true
    async function load() {
      const { data: auth } = await supabase.auth.getSession()
      const all = []
      // Supabase sends up to 1000 rows at a time
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from('entries').select('mood, entry_date')
          .eq('user_id', auth.session.user.id).order('entry_date').order('id').range(from, from + 999)
        if (error) return current && setError(error.message)
        all.push(...data)
        if (data.length < 1000) break
      }
      if (current) setEntries(all)
    }
    load()
    return () => { current = false }
  }, [])

  if (error) return <p role="alert">Could not load: {error}</p>
  if (!entries) return <p className="text-center">Loading your trends…</p>

  // Streaks: count days in a row
  const dayNumbers = [...new Set(entries.map((e) => Date.parse(e.entry_date) / 86400000))]
  let longest = 0, run = 0
  dayNumbers.forEach((d, i) => { run = d === dayNumbers[i - 1] + 1 ? run + 1 : 1; longest = Math.max(longest, run) })
  const now = new Date()
  const streak = Date.parse(key(now)) / 86400000 - dayNumbers.at(-1) <= 1 ? run : 0

  // The bars for the chosen week, month, year or lifetime
  const y = now.getFullYear(), m = now.getMonth()
  const sunday = now.getDate() - now.getDay() + offset * 7
  const shown = new Date(y, m + offset, 1)
  let buckets, title
  if (period === 'week') {
    buckets = Array.from({ length: 7 }, (_, i) => new Date(y, m, sunday + i)).map((d) => [key(d), d.getDate()])
    title = buckets[0][0] + ' to ' + buckets[6][0]
  } else if (period === 'month') {
    const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate()
    buckets = Array.from({ length: days }, (_, i) => [key(new Date(shown.getFullYear(), shown.getMonth(), i + 1)), i + 1])
    title = shown.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  } else if (period === 'year') {
    buckets = Array.from({ length: 12 }, (_, i) => [(y + offset) + '-' + String(i + 1).padStart(2, '0'), i + 1])
    title = y + offset
  } else {
    buckets = [...new Set(entries.map((e) => e.entry_date.slice(0, 4)))].map((year) => [year, year])
    title = 'All time'
  }
  const list = entries.filter((e) => buckets.some(([k]) => e.entry_date.startsWith(k)))
  const bars = buckets.map(([k, label]) => {
    const found = list.filter((e) => e.entry_date.startsWith(k))
    return { label, value: found.length ? average(found) : 0 }
  })
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, i) => {
    const found = list.filter((e) => new Date(e.entry_date + 'T12:00').getDay() === i)
    return { label, value: found.length ? average(found) : 0 }
  })
  // Stability: 100% means your moods stayed the same
  const mean = average(list)
  const spread = Math.sqrt(list.reduce((s, e) => s + (score[e.mood] - mean) ** 2, 0) / list.length)

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-center font-title text-3xl">Insights</h1>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        {[['⚡', longest, 'Longest streak'], ['🔥', streak, 'Current streak'], ['📅', dayNumbers.length, 'Lifetime days']].map(([icon, n, label]) => (
          <Card key={label} className="!p-3"><p className="text-xl font-extrabold">{icon} {n}</p>{label}</Card>
        ))}
      </div>
      <div>
        <Tabs options={['week', 'month', 'year', 'lifetime']} value={period} onChange={(p) => { setPeriod(p); setOffset(0) }} />
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Earlier" disabled={period === 'lifetime'} onClick={() => setOffset(offset - 1)} className="size-10 text-2xl disabled:opacity-20">‹</button>
          <p>{title}</p>
          <button type="button" aria-label="Later" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} className="size-10 text-2xl disabled:opacity-20">›</button>
        </div>
      </div>
      <Card className="!p-4">
        <h2 className="mb-2 font-extrabold">Mood chart</h2>
        <Tabs options={['bar', 'line', 'dots']} value={chart} onChange={setChart} />
        <Chart items={bars} type={chart} />
      </Card>
      <Card className="!p-4">
        <h2 className="mb-2 font-extrabold">Mood count</h2>
        <Tabs options={['gauge', 'radar', 'rings']} value={count} onChange={setCount} />
        <Counts list={list} type={count} />
      </Card>
      <Card className="!p-4">
        <h2 className="mb-2 font-extrabold">Average daily mood</h2>
        <Chart items={weekdays} type="bar" />
      </Card>
      <Card className="!p-4 text-center">
        <h2 className="font-extrabold">Mood stability</h2>
        <p className="font-title text-4xl">{list.length > 1 ? Math.round(100 - spread * 50) + '%' : '–'}</p>
        <p className="text-sm">{list.length > 1 ? 'Higher means steadier moods.' : 'Add at least two moods to see this.'}</p>
      </Card>
    </div>
  )
}
`

fs.writeFileSync('src/pages/Trends.jsx', page)
fs.writeFileSync('src/App.jsx', app
  .replace("import Feed from", "import Trends from './pages/Trends.jsx'\nimport Feed from")
  .replace(route, '<Route path="/trends" element={<Trends />} />'))
console.log('Done! Open the Trends tab.')
