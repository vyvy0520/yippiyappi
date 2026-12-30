// Get pages ready before you open them. Run: node setup-instant.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
if (!fs.existsSync('src/lib/memory.js')) stop('Run setup-speed.mjs first, then this again.')
const paths = ['src/pages/Feed.jsx', 'src/pages/Profile.jsx', 'src/main.jsx', 'src/index.css']
for (const p of paths) if (!fs.existsSync(p)) stop('Missing ' + p + '. Nothing changed.')
if (fs.existsSync('src/lib/warm.js')) stop('Already set up. Nothing changed.')
let [feed, profile, main, css] = paths.map((p) => fs.readFileSync(p, 'utf8'))

function swap(text, pattern, to) {
  if (!pattern.test(text)) stop('Your files look different from expected. Nothing changed.')
  return text.replace(pattern, () => to)
}

// Feed: no more "Friend" flashing before the real name
feed = swap(feed, /const \[friend, setFriend\] = useState\(["']Friend["']\)/, "const [friend, setFriend] = useRemembered('friend')")
feed = swap(feed, /\{friend\}’s Story/, "{friend ? friend + '’s Story' : 'Story'}")

// Profile: show what is already known straight away
profile = swap(profile, /const \[me, setMe\] = useState\(null\)/, "const [me, setMe] = useRemembered('me')")
profile = swap(profile, /const \[name, setName\] = useState\((""|'')\)/, "const [name, setName] = useState(() => recall('me')?.display_name ?? '')")
profile = "import { recall, useRemembered } from '../lib/memory.js'\n" + profile

const warm = `import { supabase } from './supabase.js'
import { remember, recall } from './memory.js'
import { links } from './photos.js'

const scores = { happy: 5, loved: 5, calm: 4, okay: 3, tired: 2, anxious: 2, sad: 1, angry: 1 }
const keep = (key, value) => recall(key) ?? remember(key, value)

// Fetches Feed, Stats and Profile quietly, right after the app opens
async function warmUp(user) {
  try {
    const [people, shared, mine] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('entries').select('*').eq('is_shared', true).neq('user_id', user.id)
        .order('entry_date', { ascending: false }).order('created_at', { ascending: false }).limit(30),
      supabase.from('entries').select('mood, entry_date').eq('user_id', user.id).order('entry_date').order('id').limit(1000),
    ])
    if (people.error || shared.error || mine.error) return
    // Stats handles longer histories itself
    if (mine.data.length < 1000) keep('trends', mine.data.map((e) => ({ ...e, v: scores[e.mood] })))
    const pictures = await links([
      ...shared.data.flatMap((e) => e.photos),
      ...people.data.map((p) => p.avatar_path).filter(Boolean),
    ])
    const url = (path) => pictures.find((x) => x.path === path)?.url
    const me = people.data.find((p) => p.id === user.id)
    const friend = people.data.find((p) => p.id !== user.id)
    if (me) keep('me', { ...me, email: user.email, url: url(me.avatar_path) })
    if (friend) keep('friend', friend.display_name)
    keep('feed', shared.data.map((e) => {
      const writer = people.data.find((p) => p.id === e.user_id)
      return {
        ...e,
        name: writer?.display_name ?? 'Friend',
        avatar: url(writer?.avatar_path),
        pictures: pictures.filter((p) => e.photos.includes(p.path)),
      }
    }))
  } catch { /* each page still loads by itself */ }
}

let warmed = null
supabase.auth.onAuthStateChange((_event, session) => {
  const user = session?.user
  if (user && user.id !== warmed) setTimeout(() => warmUp(user), 0)
  warmed = user?.id ?? null
})
`

fs.mkdirSync('backup-instant', { recursive: true })
for (const p of paths) fs.copyFileSync(p, 'backup-instant/' + p.split('/').pop())
fs.writeFileSync('src/lib/warm.js', warm)
fs.writeFileSync(paths[0], feed)
fs.writeFileSync(paths[1], profile)
fs.writeFileSync(paths[2], "import './lib/warm.js'\n" + main)
fs.writeFileSync(paths[3], css + '\n/* quick pages */\n.page-in { animation-duration: 0.12s; }\n')
console.log('Done! Now run: npm run build')
