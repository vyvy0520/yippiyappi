// Faster pages and mood circle. Run: node setup-speed.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const names = ['components/MoodPicker.jsx', 'pages/MyDiary.jsx', 'pages/Feed.jsx', 'pages/Trends.jsx', 'lib/photos.js']
const paths = [...names.map((n) => 'src/' + n), 'src/index.css']
for (const p of paths) if (!fs.existsSync(p)) stop('Missing ' + p + '. Nothing changed.')
if (fs.existsSync('backup-speed')) stop('Already set up. Nothing changed.')
let [picker, diary, feed, trends, photos, css] = paths.map((p) => fs.readFileSync(p, 'utf8'))

function swap(text, pattern, to, file) {
  if (!pattern.test(text)) stop(file + ' looks different from expected. Nothing changed.')
  return text.replace(pattern, to)
}

// 1. One animation for the whole circle, instead of one per face
picker = picker.replace('page-in ', '').replace('mood-pop ', '')
picker = swap(picker, /relative aspect-square/, () => 'mood-ring relative aspect-square', 'MoodPicker.jsx')
css += `
/* one smooth movement for the mood circle */
.mood-ring { animation: mood-ring 0.25s ease-out; }
@keyframes mood-ring { from { transform: scale(0.6); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .mood-ring { animation: none; } }
`

// 2. Pages show what they had last time, then quietly check for news
const memory = `import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

// Kept only while the app is open. Nothing private is written to the phone.
const memory = new Map()
let owner = null
supabase.auth.onAuthStateChange((_event, session) => {
  const id = session?.user.id ?? null
  if (id !== owner) memory.clear()
  owner = id
})

export const recall = (key) => memory.get(key)
export const remember = (key, value) => {
  memory.set(key, value)
  return value
}

export function useRemembered(key) {
  const [value, setValue] = useState(() => recall(key) ?? null)
  useEffect(() => {
    if (value !== null) remember(key, value)
  }, [key, value])
  return [value, setValue]
}
`
const addImport = (code, what) => "import { " + what + " } from '../lib/memory.js'\n" + code
for (const [name, page] of [['posts', 'feed'], ['entries', 'trends']]) {
  const pattern = new RegExp('const \\[' + name + ', set\\w+\\] = useState\\(null\\)')
  const change = (code, file) => addImport(swap(code, pattern, (m) => m.replace('useState(null)', "useRemembered('" + page + "')"), file), 'useRemembered')
  if (page === 'feed') feed = change(feed, 'Feed.jsx')
  else trends = change(trends, 'Trends.jsx')
}
const month = "'month-' + year + '-' + m"
const fresh = diary.includes('FlyToDay') ? 'fly ? null : ' : ''
diary = swap(diary, /setEntries\(null\)/, () => 'setEntries(' + fresh + '(recall(' + month + ') ?? null))', 'MyDiary.jsx')
diary = swap(diary, /else setEntries\(data\)/, () => 'else setEntries(remember(' + month + ', data))', 'MyDiary.jsx')
diary = addImport(diary, 'recall, remember')

// 3. Reuse photo links, so the same pictures are not downloaded again
photos = swap(photos, /export async function links[\s\S]*$/, () => `const saved = new Map()

export async function links(paths) {
  const old = Date.now() - 50 * 60 * 1000
  const missing = paths.filter((p) => !(saved.get(p)?.at > old))
  if (missing.length) {
    const { data, error } = await supabase.storage.from('photos').createSignedUrls(missing, 3600)
    if (error) throw error
    data.forEach((d, i) => saved.set(missing[i], { url: d.signedUrl, at: Date.now() }))
  }
  return paths.map((p) => ({ path: p, url: saved.get(p).url }))
}
`, 'photos.js')

fs.mkdirSync('backup-speed')
for (const p of paths) fs.copyFileSync(p, 'backup-speed/' + p.split('/').pop())
fs.writeFileSync('src/lib/memory.js', memory)
const results = [picker, diary, feed, trends, photos, css]
results.forEach((code, i) => fs.writeFileSync(paths[i], code))
console.log('Done! Now run: npm run build')
