// Own mood packages + no future days. Run: node setup-ourpacks.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/components/MoodFace.jsx', 'src/pages/Feed.jsx', 'src/pages/Read.jsx', 'src/pages/MyDiary.jsx', 'src/lib/pack.js']
if (!paths.every((p) => fs.existsSync(p))) stop('Run setup-moodpacks.mjs first, inside yippiyappi.')
if (fs.existsSync('backup-ourpacks')) stop('Already set up. Nothing changed.')
let [face, feed, read, diary] = paths.map((p) => fs.readFileSync(p, 'utf8'))

function swap(text, from, to) {
  if (!text.includes(from)) stop('Your files look different from expected. Nothing changed.')
  return text.replaceAll(from, () => to)
}

// Each face follows the package of the person who wrote the entry
face = swap(face, "export default function MoodFace({ mood, className = '' }) {\n  const pack = usePack()",
  "export default function MoodFace({ mood, className = '', owner }) {\n  const pack = usePack(owner)")
feed = swap(feed, '<MoodFace mood={mood}', '<MoodFace owner={post.user_id} mood={mood}')
read = swap(read, '<MoodFace mood={mood}', '<MoodFace owner={entry.user_id} mood={mood}')

// Calendar: stop at today
diary = swap(diary, 'const days = new Date(year, m + 1, 0).getDate()', `const days = new Date(year, m + 1, 0).getDate()
  const now = new Date()
  const thisMonth = year === now.getFullYear() && m === now.getMonth()`)
diary = swap(diary, 'Array.from({ length: days }', 'Array.from({ length: thisMonth ? now.getDate() : days }')
diary = swap(diary, 'onClick={() => change(1)} className="', 'onClick={() => change(1)} disabled={thisMonth} className="disabled:opacity-20 ')

const pack = `import { useSyncExternalStore } from 'react'
import { supabase } from './supabase.js'

// Everyone's chosen package, by user id
let packs = {}
let me = null
const listeners = new Set()
const tell = () => listeners.forEach((update) => update())

export async function refreshPacks() {
  const { data } = await supabase.from('profiles').select('id, mood_pack')
  if (!data) return
  packs = Object.fromEntries(data.map((p) => [p.id, p.mood_pack]))
  tell()
}

supabase.auth.onAuthStateChange((_event, session) => {
  me = session?.user.id ?? null
  if (!me) packs = {}
  // Wait a moment before asking the database, as Supabase recommends
  else setTimeout(refreshPacks, 0)
})

export async function choosePack(next) {
  const { error } = await supabase.from('profiles').update({ mood_pack: next }).eq('id', me).select().single()
  if (!error) {
    packs = { ...packs, [me]: next }
    tell()
  }
  return error
}

// No owner means "mine"
export function usePack(owner) {
  return useSyncExternalStore((update) => {
    listeners.add(update)
    return () => listeners.delete(update)
  }, () => packs[owner ?? me] ?? 'original')
}
`
// Feed checks for your friend's newest choice each time it opens
feed = swap(feed, "import MoodFace", "import { refreshPacks } from '../lib/pack.js'\nimport MoodFace")
feed = swap(feed, 'async function load() {', 'async function load() {\n      refreshPacks()')

fs.mkdirSync('backup-ourpacks')
for (const p of paths) fs.copyFileSync(p, 'backup-ourpacks/' + p.split('/').pop())
;[face, feed, read, diary, pack].forEach((code, i) => fs.writeFileSync(paths[i], code))
console.log('Done! Now run the SQL from the chat in Supabase.')
