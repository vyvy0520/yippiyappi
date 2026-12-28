// One entry per day. Run from your project folder: node setup-oneperday.mjs
import fs from 'node:fs'

const path = 'src/pages/Write.jsx'
if (!fs.existsSync(path)) {
  console.log('Run this inside your yippiyappi folder.')
  process.exit(1)
}
if (fs.existsSync('Write.backup.jsx')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}

const code = `import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { moods } from '../data/moods.js'
import MoodFace from '../components/MoodFace.jsx'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

export default function Write() {
  const { moodId } = useParams()
  const mood = moods.find((m) => m.id === moodId)
  const [now] = useState(() => new Date())
  const today = now.toLocaleDateString('en-CA')
  const [content, setContent] = useState('')
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  // If you already wrote today, open that entry
  useEffect(() => {
    let current = true
    async function load() {
      const { data: auth } = await supabase.auth.getSession()
      const { data, error } = await supabase
        .from('entries')
        .select('content')
        .eq('user_id', auth.session.user.id)
        .eq('entry_date', today)
        .maybeSingle()
      if (!current) return
      // Saving stays off if loading failed, so nothing gets overwritten
      if (error) return setError('Could not load today: ' + error.message)
      if (data) setContent(data.content)
      setStatus('ready')
    }
    load()
    return () => { current = false }
  }, [today])

  if (!mood) return <Navigate to="/" />

  async function save() {
    setError('')
    setStatus('saving')
    // "upsert" adds a new entry, or updates the one for this day
    const { error } = await supabase.from('entries').upsert(
      { mood: mood.id, content: content.trim(), is_shared: true, entry_date: today },
      { onConflict: 'user_id,entry_date' },
    )
    if (error) setError('Not saved: ' + error.message)
    setStatus(error ? 'ready' : 'saved')
  }

  if (status === 'saved')
    return (
      <Card className="text-center">
        <p className="mb-4">Your day is saved. 🌷</p>
        <Link to="/diary" className="font-extrabold underline">See my calendar</Link>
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
        placeholder={status === 'loading' ? 'Loading…' : 'Write about your day…'}
        disabled={status === 'loading'}
        maxLength={10000}
        rows={9}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="w-full rounded-3xl bg-white p-5 text-base shadow-lg shadow-plum/10"
      />
      {error && <p role="alert" className="text-rose">{error}</p>}
      <Button onClick={save} disabled={!content.trim() || status !== 'ready'} className="disabled:opacity-50">
        {status === 'saving' ? 'Saving…' : 'Save'}
      </Button>
    </div>
  )
}
`

fs.copyFileSync(path, 'Write.backup.jsx')
fs.writeFileSync(path, code)
console.log('Done! Now run the SQL from the chat in Supabase.')
