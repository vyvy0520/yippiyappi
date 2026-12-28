import { useState } from 'react'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import MoodFace from '../components/MoodFace.jsx'
import MoodPicker from '../components/MoodPicker.jsx'

export default function Home() {
  const [open, setOpen] = useState(false)
  const [mood, setMood] = useState(null)
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="flex flex-col gap-8 text-center">
      <header>
        <h1 className="font-title text-4xl">Welcome to YippiYappi</h1>
        <p className="mt-2">{today}</p>
      </header>
      <Card className="flex flex-col items-center gap-6 bg-linear-to-b from-blush to-lavender py-14">
        {mood ? <MoodFace mood={mood} className="w-28" /> : <p aria-hidden="true" className="text-6xl">🌙</p>}
        <Button className="text-lg" onClick={() => setOpen(true)}>
          How are you feeling today?
        </Button>
        {mood && <p>You feel {mood.label.toLowerCase()} {mood.emoji}. Diary writing arrives in Stage 5.</p>}
      </Card>
      {open && (
        <MoodPicker
          onClose={() => setOpen(false)}
          onPick={(picked) => {
            setMood(picked)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
