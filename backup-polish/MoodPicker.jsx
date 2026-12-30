import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { moods } from '../data/moods.js'
import MoodFace from './MoodFace.jsx'

export default function MoodPicker({ onPick, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Choose your mood" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-cream">
      <div className="relative aspect-square w-[min(94vw,26rem,75dvh)]">
        <p className="absolute top-1/2 left-1/2 w-2/5 -translate-x-1/2 -translate-y-1/2 text-center font-title text-xl">
          How’s your little heart today?
        </p>
        {moods.map((mood, i) => {
          // Spread the 8 faces evenly around a circle
          const angle = (i / moods.length) * 2 * Math.PI - Math.PI / 2
          return (
            <button
              key={mood.id}
              aria-label={mood.label}
              type="button"
              autoFocus={i === 0}
              onClick={() => onPick(mood)}
              className="mood-pop absolute flex w-1/4 -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-3xl text-xs font-extrabold active:scale-90"
              style={{ left: 50 + 37 * Math.cos(angle) + '%', top: 50 + 37 * Math.sin(angle) + '%', animationDelay: i * 40 + 'ms' }}
            >
              <MoodFace mood={mood} className="w-4/5" />
              
            </button>
          )
        })}
      </div>
      <button type="button" onClick={onClose} className="rounded-full bg-lavender px-6 py-3 font-extrabold">
        Close
      </button>
    </div>,
    document.body,
  )
}
