import { useState } from 'react'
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
      is_shared: true,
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
      {error && <p role="alert" className="text-rose">{error}</p>}
      <Button onClick={save} disabled={!content.trim() || status === 'saving'} className="disabled:opacity-50">
        {status === 'saving' ? 'Saving…' : 'Save'}
      </Button>
    </div>
  )
}
