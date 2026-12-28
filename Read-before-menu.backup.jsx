import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'

export default function Read() {
  const { id } = useParams()
  const [entry, setEntry] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    async function load() {
      try {
        const { data, error } = await supabase.from('entries').select('*').eq('id', id).single()
        if (error) throw error
        const pictures = await links(data.photos)
        const { data: auth } = await supabase.auth.getSession()
        if (current) setEntry({ ...data, pictures, mine: data.user_id === auth.session.user.id })
      } catch (e) {
        if (current) setError('Could not open this day: ' + e.message)
      }
    }
    load()
    return () => { current = false }
  }, [id])

  if (error) return <p role="alert">{error}</p>
  if (!entry) return <p className="text-center">Opening your day…</p>
  const mood = moods.find((m) => m.id === entry.mood)

  const date = new Date(entry.entry_date + 'T12:00')
  // Faint squared paper, like a notebook
  const grid = {
    backgroundImage: 'linear-gradient(#0000000d 1px, transparent 1px), linear-gradient(90deg, #0000000d 1px, transparent 1px)',
    backgroundSize: '24px 24px',
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Link to="/diary" className="font-extrabold">‹ Calendar</Link>
        {entry.mine && (
          <Link to={'/write/' + entry.mood + '?date=' + entry.entry_date} className="rounded-full border-[1.5px] border-plum px-5 py-2 font-extrabold">Edit</Link>
        )}
      </div>
      <article style={grid} className="border-2 border-plum bg-[#f7f5ec] p-5">
        <div className="w-20 text-center font-extrabold">
          <p className="border-b-2 border-plum pb-1">{date.toLocaleDateString('en-US', { weekday: 'short' })}.</p>
          <p className="pt-1">{date.getMonth() + 1}.{date.getDate()}</p>
        </div>
        <div className="flex flex-col items-center gap-3">
          <MoodFace mood={mood} className="w-32" />
          <h1 className="bg-linear-to-t from-sky from-50% to-transparent to-50% px-5 text-2xl font-extrabold">{mood.label}</h1>
        </div>
        <p style={{ fontFamily: fonts[entry.font]?.family }} className="mt-6 text-lg break-words whitespace-pre-wrap">{entry.content}</p>
        {entry.pictures.length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-5 px-2">
            {entry.pictures.map((p) => <Polaroid key={p.path} src={p.url} />)}
          </div>
        )}
      </article>
    </div>
  )
}
