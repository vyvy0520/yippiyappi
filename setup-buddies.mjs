// New fox and duck drawing. Run in your project folder: node setup-buddies.mjs
import fs from 'node:fs'

const path = 'src/components/Buddies.jsx'
if (!fs.existsSync(path)) {
  console.log('Run setup-welcome.mjs first, inside yippiyappi.')
  process.exit(1)
}

const code = `// A dango fox with a fluffy tail, and a sprout duck
const ink = { stroke: '#2b2430', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' }

export default function Buddies() {
  return (
    <svg viewBox="0 0 240 150" className="mx-auto w-64" role="img" aria-label="A fox and a duck sitting together">
      <ellipse cx="124" cy="139" rx="104" ry="7" fill="#0000000f" />

      {/* Fox: tail first, so it sits behind the body */}
      <path {...ink} fill="#ee5a36" d="M46 134C2 138-2 88 24 70c14-9 27 4 18 15-9 9-8 25 16 22z" />
      <path {...ink} fill="#fff1c9" d="M24 70c14-9 27 4 18 15-10 3-22 1-28-4q2-6 10-11z" />
      <path {...ink} fill="#ee5a36" d="M45 62 46 24q2-7 9-2l22 19q10-2 20 0l22-19q7-5 9 2l1 38c9 10 13 24 13 38 0 27-24 38-55 38s-55-11-55-38c0-14 4-28 13-38z" />
      <path fill="#ffb3a1" d="M53 45V33l12 10zM121 45V33l-12 10z" />
      <path fill="#fff1c9" d="M37 97c12-13 32-11 50 2 18-13 38-15 50-2-1 25-20 36-50 36s-49-11-50-36z" />
      <g fill="#2b2430">
        <circle cx="68" cy="79" r="4.5" />
        <circle cx="106" cy="79" r="4.5" />
        <ellipse cx="87" cy="87" rx="5" ry="3.5" />
      </g>
      <path {...ink} strokeWidth="3" fill="none" d="M79 94q4 5 8 0 4 5 8 0" />
      <path {...ink} fill="#fff1c9" d="M66 134q-2-14 9-14t9 14zM91 134q-2-14 9-14t9 14z" />

      {/* Sprout duck */}
      <path {...ink} fill="none" d="M180 61V44" />
      <path {...ink} strokeWidth="3" fill="#7fae5b" d="M180 47q-25 2-24-16 20-4 24 16zM180 47q2-22 25-20-1 21-25 20z" />
      <path {...ink} fill="#fffdf8" d="M180 60c31 0 48 24 48 46 0 21-19 30-48 30s-48-9-48-30c0-22 17-46 48-46z" />
      <g fill="#2b2430">
        <circle cx="163" cy="97" r="4" />
        <circle cx="197" cy="97" r="4" />
      </g>
      <path {...ink} strokeWidth="3" fill="#ffad33" d="M168 105q12-11 24 0-3 10-12 10t-12-10z" />

      {/* Rosy cheeks */}
      <g fill="#ff7f96" opacity="0.55">
        <ellipse cx="56" cy="90" rx="7" ry="4.5" />
        <ellipse cx="118" cy="90" rx="7" ry="4.5" />
        <ellipse cx="151" cy="108" rx="7" ry="4.5" />
        <ellipse cx="209" cy="108" rx="7" ry="4.5" />
      </g>
    </svg>
  )
}
`

fs.copyFileSync(path, 'Buddies.backup.jsx')
fs.writeFileSync(path, code)
console.log('Done! Check it with npm run dev, then push.')
