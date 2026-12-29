import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links, shrink } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

const hints = ['Wanna tell me about your day?', 'What’s going on in that little head of yours?', 'No pressure, just let it out…', 'Anything you’d like to get off your chest?']

const goodbyes = {
  happy: 'Yippiiiiiiiii',
  loved: 'Is it because of {friend} that you feel lovey dovey? :D',
  tired: 'Maybe you need more sleep, or a cup of bbt',
  okay: 'Uhhh... I don’t even know how I feel today as well',
  sad: 'T_T things will get better soon',
  anxious: 'Everything everywhere all at once...?',
  angry: 'It’s ok, it’s fine, gwenchana',
  calm: 'You did good.',
}

export default function Write() {
  const [doneId, setDoneId] = useState('')
  const [friend, setFriend] = useState('your friend')
  // A different gentle nudge each time you open the page
  const [hint] = useState(() => hints[Math.floor(Math.random() * hints.length)])
  const { moodId } = useParams()
  const navigate = useNavigate()
  const [moodPick, setMoodPick] = useState(moodId)
  const [picking, setPicking] = useState(false)
  const mood = moods.find((m) => m.id === moodPick)
  const [params] = useSearchParams()
  const editId = params.get('entry')
  const [now] = useState(() => {
    // Use the tapped day, but never a future or broken date
    const picked = new Date(params.get('date') + 'T12:00')
    return params.get('date') && params.get('date') <= new Date().toLocaleDateString('en-CA') ? picked : new Date()
  })
  const today = now.toLocaleDateString('en-CA')
  const [content, setContent] = useState('')
  const [font, setFont] = useState('opensans')
  const [photos, setPhotos] = useState([])
  const [saved, setSaved] = useState([])
  const [changed, setChanged] = useState(false)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  // auto next: fly to the calendar after 3 seconds
  useEffect(() => {
    if (!doneId) return
    const timer = setTimeout(() => {
      const box = document.getElementById('done-face').firstElementChild.getBoundingClientRect()
      const text = document.querySelector('[role="status"]').textContent
      navigate('/', { state: { fly: { mood: moodPick, date: today, text, x: box.left, y: box.top, w: box.width } } })
    }, 3000)
    return () => clearTimeout(timer)
  }, [doneId, navigate, moodPick, today])

  useEffect(() => {
    let current = true
    async function load() {
      try {
        const { data: auth } = await supabase.auth.getSession()
        const { data, error } = editId
          ? await supabase.from('entries').select('content, font, photos').eq('id', editId).single()
          : { data: null }
        if (error) throw error
        const old = data ? await links(data.photos) : []
        if (!current) return
        if (data) {
          setContent(data.content)
          setFont(data.font)
          setPhotos(old)
          setSaved(data.photos)
        }
        setStatus('ready')
      } catch (e) {
        if (current) setError('Could not load today: ' + e.message)
      }
    }
    load()
    return () => { current = false }
  }, [today, editId])

  if (!mood) return <Navigate to="/" />

  function addPhotos(event) {
    const added = [...event.target.files].slice(0, 4 - photos.length)
      .map((file) => ({ file, url: URL.createObjectURL(file) }))
    setPhotos([...photos, ...added])
    setChanged(true)
    event.target.value = ''
  }

  function discard() {
    if (doneId) return navigate('/')
    if (!changed || window.confirm('Sooo, toss your little changes?')) navigate('/')
  }

  async function publish() {
    setError('')
    setStatus('saving')
    const uploaded = []
    try {
      const { data: auth } = await supabase.auth.getSession()
      const keep = []
      for (const photo of photos) {
        if (photo.path) {
          keep.push(photo.path)
          continue
        }
        const path = auth.session.user.id + '/' + Date.now() + '-' + uploaded.length + '.jpg'
        const { error } = await supabase.storage.from('photos').upload(path, await shrink(photo.file), { contentType: 'image/jpeg' })
        if (error) throw error
        uploaded.push(path)
        keep.push(path)
      }
      const { data, error } = await (editId
        ? supabase.from('entries').update({ mood: mood.id, content: content.trim(), font, photos: keep, is_shared: true, entry_date: today }).eq('id', editId)
        : supabase.from('entries').insert({ mood: mood.id, content: content.trim(), font, photos: keep, is_shared: true, entry_date: today })).select('id').single()
      if (error) throw error
      // Delete pictures you took out of the entry
      const removed = saved.filter((p) => !keep.includes(p))
      if (removed.length) await supabase.storage.from('photos').remove(removed)
      const { data: others } = await supabase.from('profiles').select('display_name').neq('id', auth.session.user.id).limit(1)
      if (others?.[0]) setFriend(others[0].display_name)
      setDoneId(data.id)
    } catch (e) {
      if (uploaded.length) await supabase.storage.from('photos').remove(uploaded)
      setError('Not saved: ' + e.message)
      setStatus('ready')
    }
  }

  const round = 'size-12 rounded-full text-2xl shadow-md disabled:opacity-40'
  // Published: only the two buttons, your mood and a little message
  if (doneId)
    return (
      <div className="flex flex-col gap-4">
        <div className="flex justify-between">
          <button type="button" aria-label="Back to calendar" onClick={() => navigate('/')} className={round + ' bg-white'}>✕</button>
        </div>
        <header className="flex flex-col items-center">
          <span id="done-face"><MoodFace mood={mood} className="w-24" /></span>
        </header>
        <p role="status" className="page-in text-center text-xl font-extrabold">{goodbyes[mood.id].replace('{friend}', friend)}</p>
      </div>
    )
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between">
        <button type="button" aria-label="Discard" onClick={discard} disabled={status === 'saving'} className={round + ' bg-white'}>✕</button>
        <button type="button" aria-label="Publish" onClick={publish} disabled={!content.trim() || status !== 'ready'} className={round + ' bg-rose text-white'}>✓</button>
      </div>
      <header className="flex flex-col items-center">
        <button type="button" aria-label="Change mood" onClick={() => setPicking(true)}>
          <MoodFace mood={mood} className="w-24" />
        </button>
        {picking && (
          <MoodPicker onClose={() => setPicking(false)} onPick={(m) => { setMoodPick(m.id); setChanged(true); setPicking(false) }} />
        )}
        <h1 className="font-title text-3xl">{mood.label}</h1>
        <p>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      </header>
      {status !== 'ready' && !error && <p className="text-center">{status === 'saving' ? 'Tucking it in…' : 'Loading…'}</p>}
      {error && <p role="alert" className="text-rose">{error}</p>}
      <textarea aria-label="Write about your day" placeholder={hint} rows={8} maxLength={10000}
        disabled={status !== 'ready'} value={content} onChange={(e) => { setContent(e.target.value); setChanged(true) }}
        style={{ fontFamily: fonts[font].family }} className="w-full rounded-3xl bg-white p-5 text-lg shadow-lg shadow-plum/10" />
      <div className="flex gap-3">
        {status === 'ready' && photos.length < 4 && (
          <label title="Add photo" className="flex size-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-plum">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v14H4zM4 17l5-5 4 4 3-3 4 4M15.5 9h.01" /></svg>
            <input type="file" accept="image/*" multiple aria-label="Add photo" onChange={addPhotos} className="sr-only" />
          </label>
        )}
        <div title="Change font" className="relative flex size-11 items-center justify-center rounded-full border-[1.5px] border-plum">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 18L8 6l5 12M5 14h6M15 12q5-3 5 2v4M20 15q-6 0-5 2t5 0" /></svg>
          {/* An invisible dropdown sits on top of the icon */}
          <select aria-label="Change font" value={font} disabled={status !== 'ready'} onChange={(e) => { setFont(e.target.value); setChanged(true) }}
            className="absolute inset-0 cursor-pointer text-base opacity-0">
            {Object.entries(fonts).filter(([id, f]) => !f.old || id === font).map(([id, f]) => <option key={id} value={id}>{f.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-5 px-2">
        {photos.map((p) => (
          <Polaroid key={p.url} src={p.url} onRemove={status === 'ready' ? () => { setPhotos(photos.filter((x) => x !== p)); setChanged(true) } : undefined} />
        ))}
      </div>
    </div>
  )
}
