// Faces appear one by one, smoothly. Run: node setup-onebyone.mjs
import fs from 'node:fs'

const path = 'src/components/MoodPicker.jsx'
if (!fs.existsSync(path) || !fs.existsSync('src/index.css')) {
  console.log('Run this inside your yippiyappi folder.')
  process.exit(1)
}

const picker = `import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { moods } from '../data/moods.js'
import MoodFace from './MoodFace.jsx'

export default function MoodPicker({ onPick, onClose }) {
  const [ready, setReady] = useState(false)
  const [chosen, setChosen] = useState('')
  const ring = useRef(null)
  const timer = useRef()

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  // Load every face first, then start. Never wait longer than 0.4 seconds.
  useEffect(() => {
    let current = true
    const start = () => requestAnimationFrame(() => current && setReady(true))
    const pictures = [...ring.current.querySelectorAll('img')]
    Promise.all(pictures.map((img) => img.decode().catch(() => {}))).then(start)
    const giveUp = setTimeout(start, 400)
    return () => {
      current = false
      clearTimeout(giveUp)
      clearTimeout(timer.current)
    }
  }, [])

  function choose(mood) {
    if (chosen) return
    setChosen(mood.id)
    timer.current = setTimeout(() => onPick(mood), 380)
  }
  const fade = 'transition-opacity duration-300 ' + (chosen ? 'opacity-0' : '')

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Choose your mood" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-cream">
      <div ref={ring} className="@container relative aspect-square w-[min(94vw,26rem,75dvh)]">
        <p className={'absolute top-1/2 left-1/2 w-2/5 -translate-x-1/2 -translate-y-1/2 text-center text-lg font-extrabold ' + fade}>
          How’s your little heart today?
        </p>
        {moods.map((mood, i) => {
          const angle = (i / moods.length) * 2 * Math.PI - Math.PI / 2
          const picked = !chosen ? '' : chosen === mood.id ? 'scale-125' : 'scale-75 opacity-0'
          return (
            <button key={mood.id} type="button" aria-label={mood.label} onClick={() => choose(mood)}
              className={'absolute flex w-1/4 -translate-x-1/2 -translate-y-1/2 justify-center transition-[scale,opacity] duration-300 ' + picked}
              style={{ left: 50 + 37 * Math.cos(angle) + '%', top: 50 + 37 * Math.sin(angle) + '%' }}>
              <span className={'block w-4/5 ' + (ready ? 'mood-one' : 'opacity-0')}
                style={{ '--dx': -37 * Math.cos(angle) + 'cqw', '--dy': -37 * Math.sin(angle) + 'cqw', animationDelay: i * 60 + 'ms' }}>
                <MoodFace mood={mood} className="block w-full" />
              </span>
            </button>
          )
        })}
      </div>
      <button type="button" onClick={onClose} className={'rounded-full bg-lavender px-6 py-3 font-extrabold ' + fade}>Close</button>
    </div>,
    document.body,
  )
}
`

fs.copyFileSync(path, 'MoodPicker-before-onebyone.backup.jsx')
fs.writeFileSync(path, picker)
if (!fs.readFileSync('src/index.css', 'utf8').includes('.mood-one'))
  fs.appendFileSync('src/index.css', `
/* faces travel out from the middle, one at a time */
.mood-one { animation: mood-one 0.35s ease-out backwards; will-change: transform, opacity; }
@keyframes mood-one { from { transform: translate3d(var(--dx), var(--dy), 0) scale(0.3); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .mood-one { animation: none; } }
`)
console.log('Done! Now run: npm run build')
