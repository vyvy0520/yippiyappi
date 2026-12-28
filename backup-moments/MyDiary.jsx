import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { moods } from '../data/moods.js'
import MoodFace from '../components/MoodFace.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

// Turns a date into text like 2026-12-26, using your own time zone
const key = (date) => date.toLocaleDateString('en-CA')
const findMood = (id) => moods.find((m) => m.id === id)

export default function MyDiary() {
  const navigate = useNavigate()
  const [picking, setPicking] = useState('')
  const today = new Date()
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(key(today))

  const year = month.getFullYear()
  const m = month.getMonth()
  const days = new Date(year, m + 1, 0).getDate()

  useEffect(() => {
    let current = true
    async function load() {
      setEntries(null)
      setError('')
      const { data: auth } = await supabase.auth.getSession()
      const { data, error } = await supabase
        .from('entries')
        .select('*')
        .eq('user_id', auth.session.user.id)
        .gte('entry_date', key(new Date(year, m, 1)))
        .lte('entry_date', key(new Date(year, m, days)))
        .order('created_at')
      if (!current) return
      if (error) setError(error.message)
      setEntries(data ?? [])
    }
    load()
    return () => { current = false }
  }, [year, m, days])

  const change = (step) => {
    const next = new Date(year, m + step, 1)
    setMonth(next)
    setSelected(key(next))
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => change(-1)} className="size-11 rounded-full bg-sky text-xl">‹</button>
        <div className="text-center">
          <p>{year}</p>
          <h1 className="bg-linear-to-t from-sky from-40% to-transparent to-40% px-3 font-title text-3xl">
            {month.toLocaleDateString(undefined, { month: 'long' })}
          </h1>
        </div>
        <button type="button" aria-label="Next month" onClick={() => change(1)} className="size-11 rounded-full bg-sky text-xl">›</button>
      </header>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="font-extrabold">{d}</span>)}
        {Array.from({ length: month.getDay() }, (_, i) => <span key={'blank' + i} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = key(new Date(year, m, i + 1))
          // The newest entry of the day decides which face shows
          const last = (entries ?? []).findLast((e) => e.entry_date === date)
          const mood = last && findMood(last.mood)
          return (
            <button
              key={date}
              type="button"
              onClick={() => {
                setSelected(date)
                if (last) navigate('/entry/' + last.id)
                // An empty day that is not in the future opens the moods
                else if (entries && date <= key(new Date())) setPicking(date)
              }}
              aria-label={date + (mood ? ', ' + mood.label : '')}
              className={'flex aspect-square items-center justify-center rounded-full ' + (selected === date ? 'ring-2 ring-rose' : '')}
            >
              {mood ? <MoodFace mood={mood} className="w-full" /> : <span className="flex size-4/5 items-center justify-center rounded-full border-2 border-lavender">{i + 1}</span>}
            </button>
          )
        })}
      </div>

      {error && <p role="alert" className="text-rose">Could not load: {error}</p>}
      {!entries && <p className="text-center">Loading your days…</p>}
      {picking && (
        <MoodPicker onClose={() => setPicking('')} onPick={(mood) => navigate('/write/' + mood.id + '?date=' + picking)} />
      )}
    </div>
  )
}
