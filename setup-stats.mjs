// Feed tab + Stats with YippiYappi faces. Run: node setup-stats.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/App.jsx', 'src/components/BottomNav.jsx', 'src/pages/Trends.jsx']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
if (fs.existsSync('backup-stats')) stop('Already set up. Nothing changed.')
let [app, nav, stats] = paths.map((p) => fs.readFileSync(p, 'utf8'))
if (!stats.includes('function Stability')) stop('Run setup-insights.mjs first.')

function swap(text, from, to) {
  const found = typeof from === 'string' ? text.includes(from) : from.test(text)
  if (!found) stop('Your files look different from expected. Nothing changed.')
  return text.replace(from, () => to)
}

// Bottom bar: Records becomes Feed, Trends becomes Stats
nav = swap(nav, '<Tab to="/records" icon="records" label="Records" />', '<Tab to="/feed" icon="records" label="Feed" />')
nav = swap(nav, 'label="Trends"', 'label="Stats"')
nav = swap(nav, /records: '[^']*'/, "records: 'M4 6h16v12H4zM4 7l8 6 8-6'")
app = swap(app, /\{pathname === '\/' && \(\s*<div[\s\S]*?<\/div>\s*\)\}/, '')
app = swap(app, /\{pathname === '\/feed' && <Link [^\n]*<\/Link>\}/, '')
app = swap(app, "['/', '/records', '/trends', '/profile']", "['/', '/feed', '/trends', '/profile']")
app = app.replace('import { Link, Navigate', 'import { Navigate')

// Stats: your mood colours and faces
stats = swap(stats, "import MoodFace", "import { moods } from '../data/moods.js'\nimport MoodFace")
for (const [from, to] of [['#4caf6a', '#ffd86b'], ['#8cc65a', '#cfe6a8'], ['#ffc83d', '#8fd6ae'], ['#ff9530', '#c4bab0'], ['#f4473f', '#f58a8a']])
  stats = swap(stats, from, to)
stats = stats.replaceAll('#6ab04c55', '#b83d6f33').replaceAll('#6ab04c', '#b83d6f').replace('#f3f4f3', '#fff8ee').replace('>Insights</h1>', '>Stats</h1>')
stats = swap(stats, 'background: colorOf(e.v) }}', 'background: moods.find((m) => m.id === e.mood)?.color ?? colorOf(e.v) }}')

const counts = `function Counts({ list, mode }) {
  const data = moods.map((m) => ({ ...m, n: list.filter((e) => e.mood === m.id).length }))
  const max = Math.max(...data.map((d) => d.n))
  let used = 0
  const spoke = (i, r) => [100 + r * Math.sin((i * Math.PI) / 4), 100 - r * Math.cos((i * Math.PI) / 4)]
  return (
    <>
      <svg viewBox="0 0 200 200" className="mx-auto w-56">
        {mode === 'gauge' && data.map((d) => {
          const length = (d.n / list.length) * 100
          used += length
          return <path key={d.id} d="M20 130a80 80 0 0 1 160 0" fill="none" stroke={d.color} strokeWidth="30" pathLength="100" strokeDasharray={'0 ' + (used - length) + ' ' + length + ' 100'} />
        })}
        {mode === 'radar' && (
          <>
            {[27, 54, 78].map((r) => <polygon key={r} fill="none" stroke="#e4d9fb" points={data.map((_, i) => spoke(i, r).join(',')).join(' ')} />)}
            <polygon fill="#b83d6f33" stroke="#b83d6f" points={data.map((d, i) => spoke(i, (d.n / max) * 78).join(',')).join(' ')} />
            {data.map((d, i) => <circle key={d.id} r="7" fill={d.color} cx={spoke(i, 90)[0]} cy={spoke(i, 90)[1]} />)}
          </>
        )}
        {mode === 'circular' && data.map((d, i) => (
          <g key={d.id} fill="none" strokeWidth="7" transform="rotate(-90 100 100)">
            <circle cx="100" cy="100" r={92 - i * 9} stroke="#f1ecf8" />
            {d.n > 0 && <circle cx="100" cy="100" r={92 - i * 9} stroke={d.color} strokeLinecap="round" pathLength="100" strokeDasharray={(d.n / list.length) * 100 + ' 100'} />}
          </g>
        ))}
        <text x="100" y={mode === 'gauge' ? 128 : 107} textAnchor="middle" fontSize="20" fontWeight="800" fill="currentColor">{list.length}</text>
      </svg>
      <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
        {data.map((d) => <div key={d.id}><MoodFace mood={d} className="mx-auto size-9" />{d.label} {d.emoji}<br /><b>{d.n}</b></div>)}
      </div>
    </>
  )
}

`
stats = swap(stats, /function Counts[\s\S]*?(?=function Stability)/, counts)

fs.mkdirSync('backup-stats')
for (const p of paths) fs.copyFileSync(p, 'backup-stats/' + p.split('/').pop())
fs.writeFileSync(paths[0], app)
fs.writeFileSync(paths[1], nav)
fs.writeFileSync(paths[2], stats)
console.log('Done! Refresh your app.')
