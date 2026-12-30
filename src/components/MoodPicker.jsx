import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { moods } from '../data/moods.js'
import MoodFace from './MoodFace.jsx'

export default function MoodPicker({ onPick, onClose }) {
  const [chosen, setChosen] = useState('')
  const timer = useRef()

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])
  useEffect(() => () => clearTimeout(timer.current), [])

  function choose(mood) {
    if (chosen) return
    setChosen(mood.id)
    timer.current = setTimeout(() => onPick(mood), 420)
  }
  const fade = 'transition-opacity duration-300 ' + (chosen ? 'opacity-0' : '')

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Choose your mood" className="page-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-cream">
      <div className="@container relative aspect-square w-[min(94vw,26rem,75dvh)]">
        <p className={'absolute top-1/2 left-1/2 w-2/5 -translate-x-1/2 -translate-y-1/2 text-center text-lg font-extrabold ' + fade}>
          How’s your little heart today?
        </p>
        {moods.map((mood, i) => {
          const angle = (i / moods.length) * 2 * Math.PI - Math.PI / 2
          const look = !chosen ? 'active:scale-90' : chosen === mood.id ? 'scale-125' : 'scale-75 opacity-0'
          return (
            <button key={mood.id} type="button" aria-label={mood.label} onClick={() => choose(mood)}
              className={'mood-pop absolute flex w-1/4 -translate-x-1/2 -translate-y-1/2 justify-center rounded-full transition-[scale,opacity] duration-300 ease-out ' + look}
              style={{ left: 50 + 37 * Math.cos(angle) + '%', top: 50 + 37 * Math.sin(angle) + '%', '--dx': -37 * Math.cos(angle) + 'cqw', '--dy': -37 * Math.sin(angle) + 'cqw', animationDelay: i * 25 + 'ms' }}>
              <MoodFace mood={mood} className="w-4/5" />
            </button>
          )
        })}
      </div>
      <button type="button" onClick={onClose} className={'rounded-full bg-lavender px-6 py-3 font-extrabold ' + fade}>Close</button>
    </div>,
    document.body,
  )
}
