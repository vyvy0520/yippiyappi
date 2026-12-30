// Launch, refresh, mood picking and zoom. Run: node setup-polish.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['index.html', 'vite.config.js', 'src/index.css', 'src/main.jsx', 'src/components/MoodPicker.jsx', 'src/components/Launch.jsx', 'src/components/Splash.jsx']
for (const p of paths) if (!fs.existsSync(p)) stop('Missing ' + p + '. Nothing changed.')
if (fs.existsSync('backup-polish')) stop('Already set up. Nothing changed.')
let [html, vite, css, main, , , splash] = paths.map((p) => fs.readFileSync(p, 'utf8'))

// The same colour as your splash picture, so the launch blends together
const bg = splash.match(/background:\s*["'](#[0-9a-fA-F]{6})["']/)?.[1] ?? '#fdfdfd'

// 1. Android launch: matching colours, and pictures saved on the phone
if (!/registerType:\s*["']autoUpdate["'],/.test(vite)) stop('vite.config.js looks different. Nothing changed.')
const save = "globPatterns: ['**/*.{js,css,html,webp,png,svg}'],"
vite = /workbox:\s*\{/.test(vite)
  ? vite.replace(/workbox:\s*\{/, (m) => m + ' ' + save)
  : vite.replace(/registerType:\s*["']autoUpdate["'],/, (m) => m + '\n      workbox: { ' + save + ' },')
vite = vite.replace(/(background_color|theme_color):\s*["'][^"']*["']/g, (_, key) => key + ": '" + bg + "'")

// 4. No zooming
html = html
  .replace(/<meta\s+name=["']viewport["'][\s\S]*?>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />')
  .replace(/<meta\s+name=["']theme-color["'][\s\S]*?>/, '<meta name="theme-color" content="' + bg + '" />')
  .replace('</head>', () => '  <link rel="preload" as="image" href="/splash.webp" />\n    <style>html { background: ' + bg + '; }</style>\n  </head>')
css += `
/* no zooming */
html, body { touch-action: pan-x pan-y; }
input, textarea, select { font-size: max(16px, 1em) !important; }
`
if (!main.includes('gesturestart'))
  main += "\n// iPhone ignores the zoom setting, so pinching is stopped here too\ndocument.addEventListener('gesturestart', (event) => event.preventDefault())\n"

// 2. Splash only when the app is opened, not on refresh
const launch = `import { useCallback, useEffect, useState } from 'react'
import Splash from './Splash.jsx'

export default function Launch() {
  // This memory survives a refresh, but is cleared when the app is closed
  const [show, setShow] = useState(() => {
    try { return !sessionStorage.getItem('launched') } catch { return true }
  })
  useEffect(() => {
    try { sessionStorage.setItem('launched', 'yes') } catch { /* fine without it */ }
  }, [])
  const end = useCallback(() => setShow(false), [])
  return show ? <Splash onDone={end} /> : null
}
`

// 3. The chosen face grows while the others fade away
const picker = `import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { moods } from '../data/moods.js'
import MoodFace from './MoodFace.jsx'

export default function MoodPicker({ onPick, onClose }) {
  const [chosen, setChosen] = useState('')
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
  useEffect(() => () => clearTimeout(timer.current), [])

  function choose(mood) {
    if (chosen) return
    setChosen(mood.id)
    timer.current = setTimeout(() => onPick(mood), 420)
  }
  const fade = 'transition-opacity duration-300 ' + (chosen ? 'opacity-0' : '')

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Choose your mood" className="page-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-cream">
      <div className="relative aspect-square w-[min(94vw,26rem,75dvh)]">
        <p className={'absolute top-1/2 left-1/2 w-2/5 -translate-x-1/2 -translate-y-1/2 text-center text-lg font-extrabold ' + fade}>
          How’s your little heart today?
        </p>
        {moods.map((mood, i) => {
          const angle = (i / moods.length) * 2 * Math.PI - Math.PI / 2
          const look = !chosen ? 'active:scale-90' : chosen === mood.id ? 'scale-125' : 'scale-75 opacity-0'
          return (
            <button key={mood.id} type="button" aria-label={mood.label} onClick={() => choose(mood)}
              className={'mood-pop absolute flex w-1/4 -translate-x-1/2 -translate-y-1/2 justify-center rounded-full transition-all duration-300 ease-out ' + look}
              style={{ left: 50 + 37 * Math.cos(angle) + '%', top: 50 + 37 * Math.sin(angle) + '%', animationDelay: i * 40 + 'ms' }}>
              <MoodFace mood={mood} className="w-4/5" />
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

fs.mkdirSync('backup-polish')
for (const p of paths) fs.copyFileSync(p, 'backup-polish/' + p.split('/').pop())
const results = [html, vite, css, main, picker, launch]
results.forEach((code, i) => fs.writeFileSync(paths[i], code))
console.log('Done! Now run: npm run build')
