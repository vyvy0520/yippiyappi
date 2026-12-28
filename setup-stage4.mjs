// Emmo, Stage 4: moods. Run from your project folder: node setup-stage4.mjs
import fs from 'node:fs'

if (!fs.existsSync('src/pages/Home.jsx')) {
  console.log('Run this inside your yippiyappi folder.')
  process.exit(1)
}
if (fs.existsSync('backup-stage3')) {
  console.log('Stage 4 was already set up (backup-stage3 exists). Nothing changed.')
  process.exit(0)
}

const files = {}

files['src/data/moods.js'] = `export const moods = [
  { id: 'happy', label: 'Happy', emoji: '😊', color: '#ffd86b' },
  { id: 'loved', label: 'Loved', emoji: '🥰', color: '#ffb0bd' },
  { id: 'calm', label: 'Calm', emoji: '😌', color: '#cfe6a8' },
  { id: 'okay', label: 'Okay', emoji: '🙂', color: '#8fd6ae' },
  { id: 'sad', label: 'Sad', emoji: '😢', color: '#93b6d6' },
  { id: 'anxious', label: 'Anxious', emoji: '🥺', color: '#c9b2e3' },
  { id: 'angry', label: 'Angry', emoji: '😠', color: '#f58a8a' },
  { id: 'tired', label: 'Tired', emoji: '😴', color: '#c4bab0' },
]
`

files['src/components/MoodFace.jsx'] = `// Each face is drawn with SVG: paths are lines, circles are dots
const line = { fill: 'none', stroke: '#2d2433', strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
const dots = (
  <g fill="#2d2433">
    <circle cx="36" cy="49" r="4" />
    <circle cx="64" cy="49" r="4" />
  </g>
)
const cheeks = (
  <g fill="#ee6f86" opacity="0.6">
    <ellipse cx="26" cy="62" rx="6" ry="4" />
    <ellipse cx="74" cy="62" rx="6" ry="4" />
  </g>
)

const faces = {
  happy: <>{cheeks}<path {...line} d="M30 50q6-9 12 0M58 50q6-9 12 0" /><path fill="#2d2433" d="M36 61h28q-3 18-14 18t-14-18" /></>,
  loved: <>{cheeks}<path fill="#d6336c" d="M36 56l-9-8c-4-6 5-11 9-4 4-7 13-2 9 4zM64 56l-9-8c-4-6 5-11 9-4 4-7 13-2 9 4z" /><path {...line} d="M40 66q10 9 20 0" /></>,
  calm: <>{cheeks}<path {...line} d="M30 49q6 6 12 0M58 49q6 6 12 0M43 66q7 5 14 0" /><path fill="#5f9e5a" d="M50 14q2-15 17-12-3 14-17 12" /></>,
  okay: <>{dots}<path {...line} d="M41 67h18" /></>,
  sad: <>{dots}<path {...line} d="M39 72q11-12 22 0" /><path fill="#e8f6ff" d="M67 56q10 14 0 15t0-15" /></>,
  anxious: <>{dots}<path {...line} d="M29 40l13-6M71 40l-13-6M37 69q4-6 9 0t9 0t9 0" /><path fill="#e8f6ff" d="M82 24q9 13 0 14t0-14" /></>,
  angry: <>{dots}<path {...line} d="M28 36l15 7M72 36l-15 7M39 71q11-9 22 0" /></>,
  tired: <><path {...line} d="M29 49h14M57 49h14" /><ellipse cx="50" cy="68" rx="6" ry="8" fill="#2d2433" /><path {...line} strokeWidth="2.5" d="M73 18h10l-10 11h10" /></>,
}

export default function MoodFace({ mood, className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path fill={mood.color} d="M51 7C77 6 95 26 94 51S77 95 49 94 6 77 6 52 25 8 51 7Z" />
      {faces[mood.id]}
    </svg>
  )
}
`

files['src/components/MoodPicker.jsx'] = `import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { moods } from '../data/moods.js'
import MoodFace from './MoodFace.jsx'

export default function MoodPicker({ onPick, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Choose your mood" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-cream">
      <div className="relative aspect-square w-[min(94vw,26rem,75dvh)]">
        <p className="absolute top-1/2 left-1/2 w-2/5 -translate-x-1/2 -translate-y-1/2 text-center font-title text-xl">
          Hi, how was your day?
        </p>
        {moods.map((mood, i) => {
          // Spread the 8 faces evenly around a circle
          const angle = (i / moods.length) * 2 * Math.PI - Math.PI / 2
          return (
            <button
              key={mood.id}
              type="button"
              autoFocus={i === 0}
              onClick={() => onPick(mood)}
              className="mood-pop absolute flex w-1/4 -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-3xl text-xs font-extrabold active:scale-90"
              style={{ left: 50 + 37 * Math.cos(angle) + '%', top: 50 + 37 * Math.sin(angle) + '%', animationDelay: i * 40 + 'ms' }}
            >
              <MoodFace mood={mood} className="w-4/5" />
              {mood.label} {mood.emoji}
            </button>
          )
        })}
      </div>
      <button type="button" onClick={onClose} className="rounded-full bg-lavender px-6 py-3 font-extrabold">
        Close
      </button>
    </div>,
    document.body,
  )
}
`

files['src/pages/Home.jsx'] = `import { useState } from 'react'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import MoodFace from '../components/MoodFace.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

export default function Home() {
  const [open, setOpen] = useState(false)
  const [mood, setMood] = useState(null)
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="flex flex-col gap-8 text-center">
      <header>
        <h1 className="font-title text-4xl">Welcome to Emmo</h1>
        <p className="mt-2">{today}</p>
      </header>
      <Card className="flex flex-col items-center gap-6 bg-linear-to-b from-blush to-lavender py-14">
        {mood ? <MoodFace mood={mood} className="w-28" /> : <p aria-hidden="true" className="text-6xl">🌙</p>}
        <Button className="text-lg" onClick={() => setOpen(true)}>
          How are you feeling today?
        </Button>
        {mood && <p>You feel {mood.label.toLowerCase()} {mood.emoji}. Diary writing arrives in Stage 5.</p>}
      </Card>
      {open && (
        <MoodPicker
          onClose={() => setOpen(false)}
          onPick={(picked) => {
            setMood(picked)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
`

fs.mkdirSync('backup-stage3')
for (const path of ['src/pages/Home.jsx', 'src/index.css']) {
  fs.copyFileSync(path, 'backup-stage3/' + path.split('/').pop())
}
for (const [path, content] of Object.entries(files)) {
  fs.mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  fs.writeFileSync(path, content)
  console.log('Wrote ' + path)
}

// The faces start in the middle and travel out to their places
fs.appendFileSync('src/index.css', `
.mood-pop { animation: mood-pop 0.55s cubic-bezier(0.3, 1.4, 0.6, 1) backwards; }
@keyframes mood-pop { from { left: 50%; top: 50%; opacity: 0; scale: 0.2; } }
@media (prefers-reduced-motion: reduce) { .mood-pop { animation: none; } }
`)
console.log('Done! Now run: npm run dev')
