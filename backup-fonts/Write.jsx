import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links, shrink } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

export default function Write() {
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
  const [font, setFont] = useState('soft')
  const [photos, setPhotos] = useState([])
  const [saved, setSaved] = useState([])
  const [changed, setChanged] = useState(false)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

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
    if (!changed || window.confirm('Discard your changes?')) navigate('/')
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
      navigate('/entry/' + data.id)
    } catch (e) {
      if (uploaded.length) await supabase.storage.from('photos').remove(uploaded)
      setError('Not saved: ' + e.message)
      setStatus('ready')
    }
  }

  const round = 'size-12 rounded-full text-2xl shadow-md disabled:opacity-40'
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
        <h1 className="font-title text-3xl">{mood.label} {mood.emoji}</h1>
        <p>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      </header>
      {status !== 'ready' && !error && <p className="text-center">{status === 'saving' ? 'Publishing…' : 'Loading…'}</p>}
      {error && <p role="alert" className="text-rose">{error}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {Object.entries(fonts).map(([id, f]) => (
          <button key={id} type="button" aria-pressed={font === id} onClick={() => { setFont(id); setChanged(true) }}
            style={{ fontFamily: f.family }} className={'rounded-full px-4 py-2 ' + (font === id ? 'bg-lavender' : 'bg-white')}>
            {f.label}
          </button>
        ))}
      </div>
      <textarea aria-label="Write about your day" placeholder="Write about your day…" rows={8} maxLength={10000}
        disabled={status !== 'ready'} value={content} onChange={(e) => { setContent(e.target.value); setChanged(true) }}
        style={{ fontFamily: fonts[font].family }} className="w-full rounded-3xl bg-white p-5 text-lg shadow-lg shadow-plum/10" />
      <div className="grid grid-cols-2 gap-5 px-2">
        {photos.map((p) => (
          <Polaroid key={p.url} src={p.url} onRemove={status === 'ready' ? () => { setPhotos(photos.filter((x) => x !== p)); setChanged(true) } : undefined} />
        ))}
      </div>
      {status === 'ready' && photos.length < 4 && (
        <label className="cursor-pointer rounded-full bg-sky py-3 text-center font-extrabold">
          📷 Add photos
          <input type="file" accept="image/*" multiple onChange={addPhotos} className="sr-only" />
        </label>
      )}
    </div>
  )
}
