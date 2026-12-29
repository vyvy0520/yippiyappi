// Mood flies into its calendar day. Run: node setup-flytoday.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/pages/Write.jsx', 'src/pages/MyDiary.jsx']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
let [write, diary] = paths.map((p) => fs.readFileSync(p, 'utf8'))
if (diary.includes('FlyToDay')) stop('Already set up. Nothing changed.')
if (!write.includes('auto next')) stop('Run the 3 seconds command first. Nothing changed.')

function swap(text, from, to) {
  const found = typeof from === 'string' ? text.includes(from) : from.test(text)
  if (!found) stop('Your files look different from expected. Nothing changed.')
  return text.replace(from, () => to)
}

// Message screen: no tick button
write = swap(write, /\s*<button type="button" aria-label="Read my diary"[\s\S]*?<\/button>/, '')
write = swap(write, '<span><MoodFace', '<span id="done-face"><MoodFace')
// After 3 seconds, go to the calendar and remember where the face was
write = swap(write, /\/\/ auto next[\s\S]*?\}, \[doneId, navigate\]\)/, `// auto next: fly to the calendar after 3 seconds
  useEffect(() => {
    if (!doneId) return
    const timer = setTimeout(() => {
      const box = document.getElementById('done-face').firstElementChild.getBoundingClientRect()
      const text = document.querySelector('[role="status"]').textContent
      navigate('/', { state: { fly: { mood: moodPick, date: today, text, x: box.left, y: box.top, w: box.width } } })
    }, 3000)
    return () => clearTimeout(timer)
  }, [doneId, navigate, moodPick, today])`)
if (!write.includes('moodPick')) stop('Run setup-edit.mjs first. Nothing changed.')

diary = swap(diary, "import { useNavigate } from 'react-router'", "import { useLocation, useNavigate } from 'react-router'\nimport FlyToDay from '../components/FlyToDay.jsx'")
diary = swap(diary, 'useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))', `useState(() => {
    // Open the month of the diary you just published
    const d = fly ? new Date(fly.date + 'T12:00') : new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })`)
diary = swap(diary, 'const navigate = useNavigate()', 'const navigate = useNavigate()\n  const fly = useLocation().state?.fly')
diary = swap(diary, 'disabled={!entries} onClick={() => tap(date, list)}', 'data-date={date} disabled={!entries} onClick={() => tap(date, list)}')
diary = swap(diary, '{error && <p role="alert"', `{fly && <FlyToDay fly={fly} ready={!!entries || !!error} onDone={() => navigate('/', { replace: true, state: null })} />}
      {error && <p role="alert"`)

const component = `import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { moods } from '../data/moods.js'
import MoodFace from './MoodFace.jsx'

export default function FlyToDay({ fly, ready, onDone }) {
  const [target, setTarget] = useState(null)

  useEffect(() => {
    if (!ready) return
    const face = document.querySelector('[data-date="' + fly.date + '"]')?.firstElementChild
    if (!face) return onDone()
    face.style.visibility = 'hidden'
    // A short pause lets the calendar settle before measuring
    const start = setTimeout(() => {
      const box = face.getBoundingClientRect()
      setTarget({ x: box.left, y: box.top, w: box.width })
    }, 350)
    const end = setTimeout(() => { face.style.visibility = ''; onDone() }, 1500)
    return () => { clearTimeout(start); clearTimeout(end); face.style.visibility = '' }
  }, [ready])

  const at = target ?? fly
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className={'absolute inset-0 bg-cream transition-opacity duration-1000 ' + (target ? 'opacity-0' : '')}>
        <p className="absolute inset-x-6 text-center text-xl font-extrabold" style={{ top: fly.y + fly.w + 24 }}>{fly.text}</p>
      </div>
      <div className="absolute transition-all duration-1000 ease-in-out motion-reduce:transition-none" style={{ left: at.x, top: at.y, width: at.w }}>
        <MoodFace mood={moods.find((m) => m.id === fly.mood)} className="block w-full" />
      </div>
    </div>,
    document.body,
  )
}
`

fs.mkdirSync('backup-flytoday', { recursive: true })
for (const p of paths) fs.copyFileSync(p, 'backup-flytoday/' + p.split('/').pop())
fs.writeFileSync('src/components/FlyToDay.jsx', component)
fs.writeFileSync(paths[0], write)
fs.writeFileSync(paths[1], diary)
console.log('Done! Refresh your app.')
