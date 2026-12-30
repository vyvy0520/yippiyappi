import { recall, remember } from '../lib/memory.js'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import FlyToDay from '../components/FlyToDay.jsx'
import { supabase } from '../lib/supabase.js'
import { moods } from '../data/moods.js'
import MoodFace from '../components/MoodFace.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

const key = (date) => date.toLocaleDateString('en-CA')
const findMood = (id) => moods.find((m) => m.id === id)

export default function MyDiary() {
  const navigate = useNavigate()
  const fly = useLocation().state?.fly
  const [month, setMonth] = useState(() => {
    // Open the month of the diary you just published
    const d = fly ? new Date(fly.date + 'T12:00') : new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')
  const [bubble, setBubble] = useState('')
  const [picking, setPicking] = useState('')
  const year = month.getFullYear()
  const m = month.getMonth()
  const days = new Date(year, m + 1, 0).getDate()
  const now = new Date()
  const thisMonth = year === now.getFullYear() && m === now.getMonth()

  useEffect(() => {
    let current = true
    async function load() {
      setEntries(fly ? null : (recall('month-' + year + '-' + m) ?? null))
      setError('')
      const { data: auth } = await supabase.auth.getSession()
      const { data, error } = await supabase.from('entries').select('id, mood, entry_date')
        .eq('user_id', auth.session.user.id)
        .gte('entry_date', key(new Date(year, m, 1)))
        .lte('entry_date', key(new Date(year, m, days)))
        .order('created_at')
      if (!current) return
      if (error) setError(error.message)
      else setEntries(remember('month-' + year + '-' + m, data))
    }
    load()
    return () => { current = false }
  }, [year, m, days])

  function tap(date, list) {
    if (list.length > 1) return setBubble(bubble === date ? '' : date)
    setBubble('')
    if (list.length === 1) navigate('/entry/' + list[0].id)
    else if (date <= key(new Date())) setPicking(date)
  }
  const change = (step) => { setBubble(''); setMonth(new Date(year, m + step, 1)) }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => change(-1)} className="size-11 text-2xl">‹</button>
        <div className="text-center">
          <p>{year}</p>
          <h1 className="font-title text-3xl">{month.toLocaleDateString(undefined, { month: 'long' })}</h1>
        </div>
        <button type="button" aria-label="Next month" onClick={() => change(1)} disabled={thisMonth} className="disabled:opacity-20 size-11 text-2xl">›</button>
      </header>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="font-extrabold">{d}</span>)}
        {Array.from({ length: month.getDay() }, (_, i) => <span key={'blank' + i} />)}
        {Array.from({ length: thisMonth ? now.getDate() : days }, (_, i) => {
          const date = key(new Date(year, m, i + 1))
          const list = (entries ?? []).filter((e) => e.entry_date === date)
          const column = (month.getDay() + i) % 7
          const side = column < 2 ? 'left-0' : column > 4 ? 'right-0' : 'left-1/2 -translate-x-1/2'
          return (
            <div key={date} className="relative">
              <button type="button" data-date={date} disabled={!entries} onClick={() => tap(date, list)} aria-label={date + ', ' + list.length + ' moods'}
                className="flex aspect-square w-full items-center justify-center">
                {list.length ? <MoodFace mood={findMood(list.at(-1).mood)} className="w-full" />
                  : <span className="flex size-4/5 items-center justify-center rounded-full border-2 border-lavender">{i + 1}</span>}
              </button>
              {bubble === date && (
                <div className={'absolute bottom-full z-10 flex w-max max-w-48 flex-wrap justify-center gap-2 rounded-3xl bg-white p-3 shadow-xl shadow-plum/20 ' + side}>
                  {list.map((e) => (
                    <button key={e.id} type="button" aria-label={findMood(e.mood).label} onClick={() => navigate('/entry/' + e.id)}>
                      <MoodFace mood={findMood(e.mood)} className="w-12" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {fly && <FlyToDay fly={fly} ready={!!entries || !!error} onDone={() => navigate('/', { replace: true, state: null })} />}
      {error && <p role="alert" className="text-rose">Could not load: {error}</p>}
      {!entries && !error && <p className="text-center">Gathering your little days…</p>}
      {picking && <MoodPicker onClose={() => setPicking('')} onPick={(x) => navigate('/write/' + x.id + '?date=' + picking)} />}
    </div>
  )
}
