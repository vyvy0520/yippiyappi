import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'
import EntryMenu from '../components/EntryMenu.jsx'

const grid = {
  backgroundImage: 'linear-gradient(#0000000d 1px, transparent 1px), linear-gradient(90deg, #0000000d 1px, transparent 1px)',
  backgroundSize: '24px 24px',
}

// Shows the whole month, oldest first, and jumps to the mood you tapped
export default function Read() {
  const { id } = useParams()
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    async function load() {
      try {
        const one = await supabase.from('entries').select('user_id, entry_date').eq('id', id).single()
        if (one.error) throw one.error
        const [y, m] = one.data.entry_date.split('-').map(Number)
        const last = new Date(y, m, 0).toLocaleDateString('en-CA')
        const { data, error } = await supabase.from('entries').select('*').eq('user_id', one.data.user_id)
          .gte('entry_date', last.slice(0, 8) + '01').lte('entry_date', last)
          .order('entry_date').order('created_at')
        if (error) throw error
        const pictures = await links(data.flatMap((e) => e.photos))
        const { data: auth } = await supabase.auth.getSession()
        if (current) setPosts(data.map((e) => ({ ...e, mine: e.user_id === auth.session.user.id, pictures: pictures.filter((p) => e.photos.includes(p.path)) })))
      } catch (e) {
        if (current) setError('Could not open this month: ' + e.message)
      }
    }
    load()
    return () => { current = false }
  }, [id])

  useEffect(() => {
    if (posts) document.getElementById(id)?.scrollIntoView()
  }, [posts, id])

  if (error) return <p role="alert">{error}</p>
  if (!posts) return <p className="text-center">Flipping to that page…</p>

  return (
    <div className="flex flex-col gap-4">
      <header className='sticky top-0 z-20 -mx-5 -mt-[calc(env(safe-area-inset-top)+1rem)] rounded-b-3xl bg-white px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-3 shadow-md shadow-plum/10'><Link to='/' className='page-title block'>‹ Calendar</Link></header>
      {posts.map((entry) => {
        const mood = moods.find((x) => x.id === entry.mood)
        const date = new Date(entry.entry_date + 'T12:00')
        return (
          <section key={entry.id} id={entry.id} className="scroll-mt-20">
            <div className="flex h-11 justify-end">{entry.mine && <EntryMenu entry={entry} />}</div>
            <article style={grid} className="border-2 border-plum bg-[#f7f5ec] p-5">
              <div className="w-20 text-center font-extrabold">
                <p className="border-b-2 border-plum pb-1">{date.toLocaleDateString('en-US', { weekday: 'short' })}.</p>
                <p className="pt-1">{date.getMonth() + 1}.{date.getDate()}</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <MoodFace owner={entry.user_id} mood={mood} className="w-28" />
                <h2 className="text-2xl font-extrabold">{mood.label}</h2>
                <p className="text-xs">{new Date(entry.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
              </div>
              <p style={{ fontFamily: fonts[entry.font]?.family }} className="mt-5 text-lg break-words whitespace-pre-wrap">{entry.content}</p>
              <div className="mt-6 grid grid-cols-2 gap-5 px-2">
                {entry.pictures.map((p) => <Polaroid key={p.path} src={p.url} />)}
              </div>
            </article>
          </section>
        )
      })}
    </div>
  )
}
