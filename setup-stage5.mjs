// Stage 5 (part 1): diary page. Run from your project folder: node setup-stage5.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/App.jsx', 'src/pages/Home.jsx', 'src/components/MoodPicker.jsx']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside yippiyappi, after Stage 4.')
if (fs.existsSync('backup-stage4')) stop('Already set up (backup-stage4 exists). Nothing changed.')

const [oldApp, oldHome, oldPicker] = paths.map((p) => fs.readFileSync(p, 'utf8'))
const appName = oldHome.match(/Welcome to (\w+)/)?.[1] ?? 'YippiYappi'

// Show only the faces in the circle (screen readers still hear the mood)
const picker = oldPicker
  .replace('{mood.label} {mood.emoji}', '')
  .replace('key={mood.id}', 'key={mood.id}\n              aria-label={mood.label}')

const app = oldApp
  .replace("import Home from", "import Write from './pages/Write.jsx'\nimport Home from")
  .replace('<Route path="/feed"', '<Route path="/write/:moodId" element={<Write />} />\n          <Route path="/feed"')

if (picker.includes('{mood.label} {mood.emoji}') || !app.includes('/write/:moodId') || !app.includes('import Write'))
  stop('Your files look different from expected. Nothing changed.')

const home = `import { useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

export default function Home() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="flex flex-col gap-8 text-center">
      <header>
        <h1 className="font-title text-4xl">Welcome to ${appName}</h1>
        <p className="mt-2">{today}</p>
      </header>
      <Card className="flex flex-col items-center gap-6 bg-linear-to-b from-blush to-lavender py-14">
        <p aria-hidden="true" className="text-6xl">🌙</p>
        <Button className="text-lg" onClick={() => setOpen(true)}>How are you feeling today?</Button>
      </Card>
      {open && <MoodPicker onClose={() => setOpen(false)} onPick={(mood) => navigate('/write/' + mood.id)} />}
    </div>
  )
}
`

const write = `import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { moods } from '../data/moods.js'
import MoodFace from '../components/MoodFace.jsx'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

export default function Write() {
  const { moodId } = useParams()
  const mood = moods.find((m) => m.id === moodId)
  const [content, setContent] = useState('')
  const [shared, setShared] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const now = new Date()

  if (!mood) return <Navigate to="/" />

  async function save() {
    setError('')
    setStatus('saving')
    const { error } = await supabase.from('entries').insert({
      mood: mood.id,
      content: content.trim(),
      is_shared: shared,
      entry_date: now.toLocaleDateString('en-CA'),
    })
    if (error) setError('Not saved: ' + error.message)
    setStatus(error ? '' : 'saved')
  }

  if (status === 'saved')
    return (
      <Card className="text-center">
        <p className="mb-4">Your day is saved. 🌷</p>
        <Link to="/" className="font-extrabold underline">Back home</Link>
      </Card>
    )

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col items-center">
        <MoodFace mood={mood} className="w-24" />
        <h1 className="font-title text-3xl">{mood.label} {mood.emoji}</h1>
        <p>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      </header>
      <textarea
        aria-label="Write about your day"
        placeholder="Write about your day…"
        maxLength={10000}
        rows={9}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="w-full rounded-3xl bg-white p-5 text-base shadow-lg shadow-plum/10"
      />
      <label className="flex items-center gap-3 font-extrabold">
        <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="size-5" />
        {shared ? 'Shared with my friend 💌' : 'Private, only me 🔒'}
      </label>
      {error && <p role="alert" className="text-rose">{error}</p>}
      <Button onClick={save} disabled={!content.trim() || status === 'saving'} className="disabled:opacity-50">
        {status === 'saving' ? 'Saving…' : 'Save'}
      </Button>
    </div>
  )
}
`

fs.mkdirSync('backup-stage4')
for (const p of paths) fs.copyFileSync(p, 'backup-stage4/' + p.split('/').pop())
fs.writeFileSync('src/App.jsx', app)
fs.writeFileSync('src/pages/Home.jsx', home)
fs.writeFileSync('src/components/MoodPicker.jsx', picker)
fs.writeFileSync('src/pages/Write.jsx', write)

fs.writeFileSync('diary-table.sql', `-- Paste into Supabase: SQL Editor, then Run
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mood text not null check (mood in ('happy','loved','calm','okay','sad','anxious','angry','tired')),
  content text not null check (char_length(content) between 1 and 10000),
  is_shared boolean not null default false,
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.entries enable row level security;
revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;

-- For now everyone sees only their own entries. Sharing is added with the feed.
create policy "read own" on public.entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "edit own" on public.entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.entries for delete to authenticated using ((select auth.uid()) = user_id);
`)
console.log('Done! Next: run diary-table.sql in the Supabase SQL Editor, then npm run dev')
