// Photos, fonts and reading page. Run in your project folder: node setup-photos.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/pages/Write.jsx', 'src/pages/MyDiary.jsx', 'src/App.jsx', 'src/index.css']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
if (fs.existsSync('backup-photos')) stop('Already set up. Nothing changed.')
const [oldWrite, oldDiary, oldApp, oldCss] = paths.map((p) => fs.readFileSync(p, 'utf8'))
if (!oldWrite.includes('upsert')) stop('Run setup-oneperday.mjs first.')

// Calendar: tapping a written day opens its own page
const diary = oldDiary
  .replace("import { supabase }", "import { useNavigate } from 'react-router'\nimport { supabase }")
  .replace('const today = new Date()', 'const navigate = useNavigate()\n  const today = new Date()')
  .replace('onClick={() => setSelected(date)}', "onClick={() => (last ? navigate('/entry/' + last.id) : setSelected(date))}")
  .replace(/.*const dayEntries = .*\r?\n/, '')
  .replace(/\s*\{entries && !error && dayEntries[\s\S]*\}\)\}/, '')
  .replace(/import Card from .*\r?\n/, '')

const app = oldApp
  .replace("import Home from", "import Read from './pages/Read.jsx'\nimport Home from")
  .replace('<Route path="/feed"', '<Route path="/entry/:id" element={<Read />} />\n          <Route path="/feed"')

if (!diary.includes("'/entry/'") || diary.includes('dayEntries') || !app.includes('/entry/:id'))
  stop('Your files look different from expected. Nothing changed.')

const files = {}
files['src/data/fonts.js'] = `export const fonts = {
  soft: { label: 'Soft', family: "'Nunito', sans-serif" },
  classic: { label: 'Classic', family: "'Fraunces', serif" },
  handwritten: { label: 'Handwritten', family: "'Caveat', cursive" },
  neat: { label: 'Neat', family: "'Patrick Hand', cursive" },
}
`
files['src/components/Polaroid.jsx'] = `export default function Polaroid({ src, onRemove }) {
  return (
    <figure className="relative bg-white p-2 pb-9 shadow-lg shadow-plum/20 odd:-rotate-3 even:rotate-3">
      <img src={src} alt="Diary photo" className="aspect-square w-full object-cover" />
      {onRemove && (
        <button type="button" aria-label="Remove photo" onClick={onRemove} className="absolute -top-3 -right-3 size-8 rounded-full bg-rose text-white">✕</button>
      )}
    </figure>
  )
}
`
files['src/lib/photos.js'] = `import { supabase } from './supabase.js'

// Shrinks a picture before upload. This also removes hidden location data.
export async function shrink(file) {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1400 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = image.width * scale
  canvas.height = image.height * scale
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
}

// Photos are private, so we ask for links that expire after an hour
export async function links(paths) {
  if (!paths.length) return []
  const { data, error } = await supabase.storage.from('photos').createSignedUrls(paths, 3600)
  if (error) throw error
  return data.map((d, i) => ({ path: paths[i], url: d.signedUrl }))
}
`
files['src/pages/Write.jsx'] = `import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links, shrink } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'

export default function Write() {
  const { moodId } = useParams()
  const navigate = useNavigate()
  const mood = moods.find((m) => m.id === moodId)
  const [now] = useState(() => new Date())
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
        const { data, error } = await supabase.from('entries').select('content, font, photos')
          .eq('user_id', auth.session.user.id).eq('entry_date', today).maybeSingle()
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
  }, [today])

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
      const { data, error } = await supabase.from('entries').upsert(
        { mood: mood.id, content: content.trim(), font, photos: keep, is_shared: true, entry_date: today },
        { onConflict: 'user_id,entry_date' },
      ).select('id').single()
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
        <MoodFace mood={mood} className="w-24" />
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
`
files['src/pages/Read.jsx'] = `import { useEffect, useState } from 'react'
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
`

fs.mkdirSync('backup-photos')
for (const p of paths) fs.copyFileSync(p, 'backup-photos/' + p.split('/').pop())
for (const [p, code] of Object.entries(files)) fs.writeFileSync(p, code)
fs.writeFileSync('src/pages/MyDiary.jsx', diary)
fs.writeFileSync('src/App.jsx', app)
fs.writeFileSync('src/index.css', "@import url('https://fonts.googleapis.com/css2?family=Caveat&family=Patrick+Hand&display=swap');\n" + oldCss)

fs.writeFileSync('photos.sql', `-- Paste into Supabase: SQL Editor, then Run
alter table public.entries
  add column if not exists font text not null default 'soft',
  add column if not exists photos text[] not null default '{}';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- Each person can only use the folder named after their own user id
create policy "see own photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "add own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

notify pgrst, 'reload schema';
`)
console.log('Done! Now run photos.sql in the Supabase SQL Editor.')
