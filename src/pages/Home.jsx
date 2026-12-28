import { useState } from 'react'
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
        <h1 className="font-title text-4xl">Welcome to YippiYappi</h1>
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
