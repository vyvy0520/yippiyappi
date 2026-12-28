import { useState } from 'react'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

export default function Home() {
  const [showNote, setShowNote] = useState(false)
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="flex flex-col gap-8 text-center">
      <header>
        <h1 className="font-title text-4xl">Welcome to YippiYappi</h1>
        <p className="mt-2">{today}</p>
      </header>
      <Card className="bg-linear-to-b from-blush to-lavender py-14">
        <p aria-hidden="true" className="mb-6 text-6xl">🌙</p>
        <Button className="text-lg" onClick={() => setShowNote(true)}>
          How are you feeling today?
        </Button>
        {showNote && <p className="mt-4">Mood choices arrive in Stage 4 🌱</p>}
      </Card>
    </div>
  )
}
