import { usePack } from '../lib/pack.js'
// Each face is drawn with SVG: paths are lines, circles are dots
const line = { fill: 'none', stroke: '#2d2433', strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
const dots = (
  <g fill="#2d2433">
    <circle cx="36" cy="49" r="4" />
    <circle cx="64" cy="49" r="4" />
  </g>
)
const cheeks = (
  <g fill="#ee6f86" opacity="0.6">
    <ellipse cx="26" cy="62" rx="6" ry="4" />
    <ellipse cx="74" cy="62" rx="6" ry="4" />
  </g>
)

const faces = {
  happy: <>{cheeks}<path {...line} d="M30 50q6-9 12 0M58 50q6-9 12 0" /><path fill="#2d2433" d="M36 61h28q-3 18-14 18t-14-18" /></>,
  loved: <>{cheeks}<path fill="#d6336c" d="M36 56l-9-8c-4-6 5-11 9-4 4-7 13-2 9 4zM64 56l-9-8c-4-6 5-11 9-4 4-7 13-2 9 4z" /><path {...line} d="M40 66q10 9 20 0" /></>,
  calm: <>{cheeks}<path {...line} d="M30 49q6 6 12 0M58 49q6 6 12 0M43 66q7 5 14 0" /><path fill="#5f9e5a" d="M50 14q2-15 17-12-3 14-17 12" /></>,
  okay: <>{dots}<path {...line} d="M41 67h18" /></>,
  sad: <>{dots}<path {...line} d="M39 72q11-12 22 0" /><path fill="#e8f6ff" d="M67 56q10 14 0 15t0-15" /></>,
  anxious: <>{dots}<path {...line} d="M29 40l13-6M71 40l-13-6M37 69q4-6 9 0t9 0t9 0" /><path fill="#e8f6ff" d="M82 24q9 13 0 14t0-14" /></>,
  angry: <>{dots}<path {...line} d="M28 36l15 7M72 36l-15 7M39 71q11-9 22 0" /></>,
  tired: <><path {...line} d="M29 49h14M57 49h14" /><ellipse cx="50" cy="68" rx="6" ry="8" fill="#2d2433" /><path {...line} strokeWidth="2.5" d="M73 18h10l-10 11h10" /></>,
}

function OriginalFace({ mood, className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path fill={mood.color} d="M51 7C77 6 95 26 94 51S77 95 49 94 6 77 6 52 25 8 51 7Z" />
      {faces[mood.id]}
    </svg>
  )
}

export default function MoodFace({ mood, className = '', owner }) {
  const pack = usePack(owner)
  if (pack !== 'duck' && pack !== 'fox') return <OriginalFace mood={mood} className={className} />
  return <img src={'/moods/' + pack + '-' + mood.id + '.webp'} alt="" className={'aspect-square object-contain ' + className} />
}
