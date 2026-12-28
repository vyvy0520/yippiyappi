import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'
import Card from '../components/Card.jsx'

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
        if (current) setEntry({ ...data, pictures })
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

  return (
    <div className="flex flex-col gap-5">
      <Link to="/diary" className="font-extrabold">‹ Calendar</Link>
      <header className="flex flex-col items-center">
        <MoodFace mood={mood} className="w-24" />
        <h1 className="font-title text-3xl">{mood.label} {mood.emoji}</h1>
        <p>{new Date(entry.entry_date + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
      </header>
      <Card>
        <p style={{ fontFamily: fonts[entry.font]?.family }} className="text-lg break-words whitespace-pre-wrap">{entry.content}</p>
      </Card>
      <div className="grid grid-cols-2 gap-5 px-2">
        {entry.pictures.map((p) => <Polaroid key={p.path} src={p.url} />)}
      </div>
    </div>
  )
}
