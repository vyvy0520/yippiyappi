import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { moods } from '../data/moods.js'
import MoodFace from './MoodFace.jsx'

export default function FlyToDay({ fly, ready, onDone }) {
  const [target, setTarget] = useState(null)

  useEffect(() => {
    if (!ready) return
    const face = document.querySelector('[data-date="' + fly.date + '"]')?.firstElementChild
    if (!face) return onDone()
    face.style.visibility = 'hidden'
    // A short pause lets the calendar settle before measuring
    const start = setTimeout(() => {
      const box = face.getBoundingClientRect()
      setTarget({ x: box.left, y: box.top, w: box.width })
    }, 350)
    const end = setTimeout(() => { face.style.visibility = ''; onDone() }, 1500)
    return () => { clearTimeout(start); clearTimeout(end); face.style.visibility = '' }
  }, [ready])

  const at = target ?? fly
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className={'absolute inset-0 bg-cream transition-opacity duration-1000 ' + (target ? 'opacity-0' : '')}>
        <p className="absolute inset-x-0 mx-auto max-w-md px-5 text-center text-xl font-extrabold" style={{ top: fly.y + fly.w + 16 }}>{fly.text}</p>
      </div>
      <div className="absolute transition-all duration-1000 ease-in-out motion-reduce:transition-none" style={{ left: at.x, top: at.y, width: at.w }}>
        <MoodFace mood={moods.find((m) => m.id === fly.mood)} className="block w-full" />
      </div>
    </div>,
    document.body,
  )
}
