// Detailed Trends page. Run in your project folder: node setup-insights.mjs
import fs from 'node:fs'

const path = 'src/pages/Trends.jsx'
if (!fs.existsSync(path)) {
  console.log('Run setup-trends.mjs first.')
  process.exit(1)
}
if (fs.existsSync('Trends.backup.jsx')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}

const page = `import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import MoodFace from '../components/MoodFace.jsx'

// Five levels, built from your eight moods
const levels = [
  { v: 5, label: 'Great', ids: ['happy', 'loved'], face: 'happy', color: '#4caf6a' },
  { v: 4, label: 'Good', ids: ['calm'], face: 'calm', color: '#8cc65a' },
  { v: 3, label: 'Okay', ids: ['okay'], face: 'okay', color: '#ffc83d' },
  { v: 2, label: 'Not good', ids: ['tired', 'anxious'], face: 'tired', color: '#ff9530' },
  { v: 1, label: 'Bad', ids: ['sad', 'angry'], face: 'angry', color: '#f4473f' },
]
const score = (mood) => levels.find((l) => l.ids.includes(mood)).v
const colorOf = (v) => levels[5 - Math.round(v)].color
const Face = ({ level, className }) => <MoodFace mood={{ id: level.face, color: level.color }} className={className} />
const key = (d) => d.toLocaleDateString('en-CA')
const noon = (s) => new Date(s + 'T12:00')
const average = (list) => list.reduce((s, e) => s + e.v, 0) / list.length
const nice = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

// One value per logged day. Missing days are left out, never counted as neutral.
function daily(list) {
  return [...new Set(list.map((e) => e.entry_date))].sort()
    .map((date) => ({ date, v: average(list.filter((e) => e.entry_date === date)) }))
}

// Each card keeps its own time filter
function useRange(entries) {
  const [period, setPeriod] = useState('weekly')
  const [offset, setOffset] = useState(0)
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth()
  const monday = now.getDate() - ((now.getDay() + 6) % 7) + offset * 7
  let buckets, title
  if (period === 'weekly') {
    const days = Array.from({ length: 7 }, (_, i) => new Date(y, m, monday + i))
    buckets = days.map((d) => ({ id: key(d), label: d.getDate(), name: nice(d) }))
    title = nice(days[0]) + ' – ' + nice(days[6])
  } else if (period === 'monthly') {
    const first = new Date(y, m + offset, 1)
    const count = new Date(y, m + offset + 1, 0).getDate()
    buckets = Array.from({ length: count }, (_, i) => {
      const d = new Date(first.getFullYear(), first.getMonth(), i + 1)
      return { id: key(d), label: i % 5 ? '' : i + 1, name: nice(d) }
    })
    title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  } else if (period === 'yearly') {
    buckets = Array.from({ length: 12 }, (_, i) => ({ id: (y + offset) + '-' + String(i + 1).padStart(2, '0'), label: i + 1, name: new Date(y + offset, i, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) }))
    title = String(y + offset)
  } else {
    buckets = [...new Set(entries.map((e) => e.entry_date.slice(0, 4)))].map((year) => ({ id: year, label: year, name: year }))
    title = 'All time'
  }
  const list = entries.filter((e) => buckets.some((b) => e.entry_date.startsWith(b.id)))
  const change = (p) => { setPeriod(p); setOffset(0) }
  return { period, change, offset, setOffset, buckets, title, list }
}

function Panel({ title, range, modes, mode, setMode, children }) {
  return (
    <section className="rounded-2xl bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold">{title}</h2>
        <div className="flex gap-1">
          {modes?.map((o) => (
            <button key={o} type="button" aria-pressed={mode === o} onClick={() => setMode(o)}
              className={'rounded-lg px-2 py-1 text-[11px] capitalize ' + (mode === o ? 'bg-[#6ab04c] text-white' : 'bg-gray-100')}>{o}</button>
          ))}
        </div>
      </div>
      <div className="my-2 grid grid-cols-4 rounded-lg bg-gray-100 p-1">
        {['weekly', 'monthly', 'yearly', 'lifetime'].map((p) => (
          <button key={p} type="button" aria-pressed={range.period === p} onClick={() => range.change(p)}
            className={'rounded-md py-1 text-[11px] capitalize ' + (range.period === p ? 'bg-[#6ab04c] text-white' : '')}>{p}</button>
        ))}
      </div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <button type="button" aria-label="Previous" disabled={range.period === 'lifetime'} onClick={() => range.setOffset(range.offset - 1)} className="size-8 text-lg disabled:opacity-20">‹</button>
        {range.title}
        <button type="button" aria-label="Next" disabled={range.offset >= 0} onClick={() => range.setOffset(range.offset + 1)} className="size-8 text-lg disabled:opacity-20">›</button>
      </div>
      {range.list.length ? children : <p className="py-8 text-center text-xs">No moods logged in this period.</p>}
    </section>
  )
}

// Each column: { id, label, name, items: entries }
function Chart({ columns, type }) {
  const [tip, setTip] = useState(null)
  const data = columns.map((c, i) => ({ ...c, x: ((i + 0.5) / columns.length) * 100, v: c.items.length ? average(c.items) : 0 }))
  const height = (v) => (v / 5) * 100 - 8
  const points = data.filter((d) => d.v)
  const show = (d) => setTip(d.name + ' · average ' + d.v.toFixed(1) + ' · ' + d.items.length + (d.items.length === 1 ? ' entry' : ' entries'))
  return (
    <div>
      <p aria-live="polite" className="h-8 text-center text-[11px]">{tip ?? 'Tap the chart for details'}</p>
      <div className="flex gap-2">
        <div className="flex h-36 flex-col justify-between">
          {levels.map((l) => <Face key={l.v} level={l} className="size-5" />)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-36">
            {type === 'line' && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
                <polyline fill="none" stroke="#6ab04c" strokeWidth="2" vectorEffect="non-scaling-stroke" points={points.map((d) => d.x + ',' + (100 - height(d.v))).join(' ')} />
              </svg>
            )}
            {points.map((d) => type === 'bar' ? (
              <button key={d.id} type="button" aria-label={d.name} title={d.name} onClick={() => show(d)} onMouseEnter={() => show(d)}
                className="absolute bottom-0 -translate-x-1/2 rounded-full transition-all duration-500"
                style={{ left: d.x + '%', height: height(d.v) + '%', width: 60 / columns.length + '%', background: colorOf(d.v) }} />
            ) : (type === 'scatter' ? d.items : [d]).map((e, n) => (
              <button key={d.id + n} type="button" aria-label={d.name} title={d.name} onClick={() => show(d)} onMouseEnter={() => show(d)}
                className="absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full transition-all duration-500"
                style={{ left: d.x + '%', bottom: height(e.v) + '%', background: colorOf(e.v) }} />
            )))}
          </div>
          <div className="flex text-center text-[10px]">
            {data.map((d) => <span key={d.id} className="min-w-0 flex-1 whitespace-nowrap">{d.label}</span>)}
          </div>
        </div>
      </div>
    </div>
  )
}

function Counts({ list, mode }) {
  const data = levels.map((l) => ({ ...l, n: list.filter((e) => e.v === l.v).length }))
  const max = Math.max(...data.map((d) => d.n))
  let used = 0
  const spoke = (i, r) => [100 + r * Math.sin((i * 2 * Math.PI) / 5), 100 - r * Math.cos((i * 2 * Math.PI) / 5)].join(',')
  return (
    <>
      <svg viewBox="0 0 200 200" className="mx-auto w-52">
        {mode === 'gauge' && [...data].reverse().map((d) => {
          const length = (d.n / list.length) * 100
          used += length
          return <path key={d.v} d="M20 130a80 80 0 0 1 160 0" fill="none" stroke={d.color} strokeWidth="30" pathLength="100" strokeDasharray={'0 ' + (used - length) + ' ' + length + ' 100'} />
        })}
        {mode === 'radar' && (
          <>
            {[27, 54, 80].map((r) => <polygon key={r} fill="none" stroke="#ddd" points={data.map((_, i) => spoke(i, r)).join(' ')} />)}
            <polygon fill="#6ab04c55" stroke="#6ab04c" points={data.map((d, i) => spoke(i, (d.n / max) * 80)).join(' ')} />
            {data.map((d, i) => <circle key={d.v} r="7" fill={d.color} cx={spoke(i, 90).split(',')[0]} cy={spoke(i, 90).split(',')[1]} />)}
          </>
        )}
        {mode === 'circular' && data.map((d, i) => (
          <g key={d.v} fill="none" strokeWidth="9" transform="rotate(-90 100 100)">
            <circle cx="100" cy="100" r={90 - i * 13} stroke="#eee" />
            {d.n > 0 && <circle cx="100" cy="100" r={90 - i * 13} stroke={d.color} strokeLinecap="round" pathLength="100" strokeDasharray={(d.n / list.length) * 100 + ' 100'} />}
          </g>
        ))}
        <text x="100" y={mode === 'gauge' ? 128 : 107} textAnchor="middle" fontSize="22" fontWeight="800">{list.length}</text>
      </svg>
      <div className="grid grid-cols-5 text-center text-[10px]">
        {data.map((d) => <div key={d.v}><Face level={d} className="mx-auto size-8" />{d.label}<br /><b>{d.n}</b></div>)}
      </div>
    </>
  )
}

function Stability({ list }) {
  const days = daily(list)
  if (days.length < 3) return <p className="py-4 text-center text-xs">Log at least 3 different days to see this.</p>
  const mean = average(days)
  const spread = Math.sqrt(days.reduce((s, d) => s + (d.v - mean) ** 2, 0) / days.length)
  const changes = days.slice(1).map((d, i) => Math.abs(d.v - days[i].v))
  const consistency = Math.round((changes.filter((c) => c < 1).length / changes.length) * 100)
  const swings = changes.filter((c) => c >= 2).length
  const half = Math.floor(days.length / 2)
  const shift = average(days.slice(-half)) - average(days.slice(0, half))
  const trend = shift > 0.3 ? 'Brighter' : shift < -0.3 ? 'Heavier' : 'Steady'
  const best = [...days].sort((a, b) => b.v - a.v)[0]
  return (
    <>
      <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
        {[[Math.round(100 - spread * 50) + '%', 'Stability'], [consistency + '%', 'Consistency'], [swings, 'Big swings'], [trend, 'Recent trend']].map(([value, label]) => (
          <div key={label} className="rounded-xl bg-gray-100 p-2"><p className="text-lg font-extrabold">{value}</p>{label}</div>
        ))}
      </div>
      <p className="mt-3 text-xs">
        Your average was {mean.toFixed(1)} out of 5 across {days.length} logged days. One of your brightest was {nice(noon(best.date))}.{' '}
        {trend === 'Steady' ? 'Your earlier and later days felt about the same.' : 'Your later days felt ' + trend.toLowerCase() + ' than your earlier ones.'}
      </p>
    </>
  )
}

function Insights({ entries }) {
  const chart = useRange(entries), count = useRange(entries), week = useRange(entries), steady = useRange(entries)
  const [chartMode, setChartMode] = useState('bar')
  const [countMode, setCountMode] = useState('gauge')

  const numbers = daily(entries).map((d) => Date.parse(d.date) / 86400000)
  let longest = 0, run = 0
  numbers.forEach((d, i) => { run = d === numbers[i - 1] + 1 ? run + 1 : 1; longest = Math.max(longest, run) })
  const current = Date.parse(key(new Date())) / 86400000 - numbers.at(-1) <= 1 ? run : 0

  const columns = chart.buckets.map((b) => ({ ...b, items: chart.list.filter((e) => e.entry_date.startsWith(b.id)) }))
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({
    id: label, label, name: label + 's', items: week.list.filter((e) => (noon(e.entry_date).getDay() + 6) % 7 === i),
  }))

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-center text-lg font-extrabold">Insights</h1>
      <div className="grid grid-cols-3 gap-2">
        {[['⚡', longest, 'Longest Streak'], ['🔥', current, 'Current Streak'], ['📅', numbers.length, 'Lifetime Days']].map(([icon, n, label]) => (
          <div key={label} className="rounded-xl bg-white p-2 text-[10px] shadow-sm"><p className="text-base font-extrabold">{icon} {n}</p>{label}</div>
        ))}
      </div>
      <Panel title="Mood Chart" range={chart} modes={['bar', 'line', 'scatter']} mode={chartMode} setMode={setChartMode}>
        <Chart key={chart.title} columns={columns} type={chartMode} />
      </Panel>
      <Panel title="Mood Count" range={count} modes={['gauge', 'radar', 'circular']} mode={countMode} setMode={setCountMode}>
        <Counts list={count.list} mode={countMode} />
      </Panel>
      <Panel title="Average Daily Mood" range={week}>
        <Chart key={week.title} columns={weekdays} type="bar" />
      </Panel>
      <Panel title="Mood Stability" range={steady}>
        <Stability list={steady.list} />
      </Panel>
    </div>
  )
}

export default function Trends() {
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    async function load() {
      const { data: auth } = await supabase.auth.getSession()
      const all = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from('entries').select('mood, entry_date')
          .eq('user_id', auth.session.user.id).order('entry_date').order('id').range(from, from + 999)
        if (error) return current && setError(error.message)
        all.push(...data)
        if (data.length < 1000) break
      }
      if (current) setEntries(all.map((e) => ({ ...e, v: score(e.mood) })))
    }
    load()
    return () => { current = false }
  }, [])

  return (
    <>
      <div className="fixed inset-0 -z-10 bg-[#f3f4f3]" />
      {error && <p role="alert">Could not load: {error}</p>}
      {!entries && !error && <p className="text-center">Loading your trends…</p>}
      {entries && <Insights entries={entries} />}
    </>
  )
}
`

fs.copyFileSync(path, 'Trends.backup.jsx')
fs.writeFileSync(path, page)
console.log('Done! Refresh the Trends tab.')
