// A fox and a duck, shaped like soft dango, sitting together
const line = { fill: 'none', stroke: '#3a3448', strokeWidth: 3, strokeLinecap: 'round' }

export default function Buddies() {
  return (
    <svg viewBox="0 0 220 130" className="mx-auto w-60" role="img" aria-label="A fox and a duck sitting together">
      <ellipse cx="110" cy="118" rx="95" ry="6" fill="#0000000f" />
      {/* Fox */}
      <path fill="#f59a5b" d="M32 55 36 18 62 40ZM78 40 104 18 108 55Z" />
      <path fill="#ffd9c2" d="M39 45 41 29 52 40ZM88 40 99 29 101 45Z" />
      <ellipse cx="70" cy="78" rx="46" ry="40" fill="#f59a5b" />
      <path fill="#fff7ee" d="M29 90q20-20 41-4 21-16 41 4-12 28-41 28T29 90Z" />
      <path {...line} d="M47 72q6-7 12 0M81 72q6-7 12 0M63 91q4 5 7 0 3 5 7 0" />
      <ellipse cx="70" cy="85" rx="4" ry="3" fill="#3a3448" />
      {/* Duck */}
      <path {...line} stroke="#f4bd3b" d="M152 42q-3-14 7-17M153 40q6-9 13-7" />
      <ellipse cx="153" cy="79" rx="43" ry="39" fill="#ffd95e" />
      <path {...line} d="M133 72q5-6 11 0M163 72q5-6 11 0" />
      <path fill="#f59a3c" d="M141 85q12-10 25 0-12 14-25 0Z" />
      <g fill="#f4808f" opacity="0.5">
        <ellipse cx="43" cy="84" rx="6" ry="4" />
        <ellipse cx="129" cy="86" rx="6" ry="4" />
        <ellipse cx="180" cy="86" rx="6" ry="4" />
      </g>
    </svg>
  )
}
