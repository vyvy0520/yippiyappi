import { supabase } from './supabase.js'
import { remember, recall } from './memory.js'
import { links } from './photos.js'

const scores = { happy: 5, loved: 5, calm: 4, okay: 3, tired: 2, anxious: 2, sad: 1, angry: 1 }
const keep = (key, value) => recall(key) ?? remember(key, value)

// Fetches Feed, Stats and Profile quietly, right after the app opens
async function warmUp(user) {
  const info = user.user_metadata
  keep('reminder', { on: info.reminder_on ?? false, time: info.reminder_time ?? '21:00' })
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
