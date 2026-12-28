// Soft-style duck and fox. Run in your project folder: node setup-softbuddies.mjs
import fs from 'node:fs'

const path = 'src/components/Buddies.jsx'
if (!fs.existsSync(path)) {
  console.log('Run setup-welcome.mjs first, inside yippiyappi.')
  process.exit(1)
}

const code = `// A big soft duck and a little fox snuggled up
const ink = { stroke: '#8a6350', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' }

export default function Buddies() {
  return (
    <svg viewBox="0 0 260 160" className="mx-auto w-72 max-w-full" role="img" aria-label="A big duck and a little fox sitting together">
      <ellipse cx="135" cy="146" rx="112" ry="8" fill="#8a635020" />

      {/* Duck, on the left */}
      <path {...ink} fill="#fffdf6" d="M29 100q-17-2-19-15 9 4 14 0 4 6 11 4z" />
      <path {...ink} fill="#fffdf6" d="M96 30c48 0 75 40 75 76 0 29-25 40-75 40s-76-11-76-40c0-36 28-76 76-76z" />
      <path fill="#efe6d8" opacity="0.7" d="M23 112c6 23 33 31 73 31s66-7 73-28c-1 22-26 29-73 29s-70-9-73-32z" />
      <path {...ink} fill="#fffdf6" d="M36 93q24-2 34 19-7-1-10 3-4-5-11-2-14-5-13-20z" />
      <ellipse cx="85" cy="74" rx="4" ry="7.5" fill="#4a3228" />
      <ellipse cx="129" cy="74" rx="4" ry="7.5" fill="#4a3228" />
      <path {...ink} fill="#ffbd55" d="M107 80c9 0 12 8 20 11q-6 9-20 9t-20-9c8-3 11-11 20-11z" />
      <path {...ink} fill="none" d="M91 92q16 5 32 0M96 30q-1-8 2-13" />
      <path {...ink} fill="#a9c97f" d="M98 19q-18 1-18-12 15-2 18 12zM98 19q3-15 19-13-1 15-19 13z" />

      {/* Little fox, leaning on the duck */}
      <path {...ink} fill="#f4a460" d="M220 138c28 2 34-22 24-38-12 5-15 17-12 24z" />
      <path fill="#fff1d6" d="M244 101c-8 3-12 9-13 15l7-3 2 5 7-3q0-8-3-14z" />
      <path {...ink} fill="#f4a460" d="M155 102 153 72q1-5 6-2l19 16q10-3 20 0l19-16q5-3 6 2l-2 30c8 8 11 17 11 25 0 15-18 20-44 20s-44-5-44-20c0-9 3-18 11-25z" />
      <path fill="#fff1d6" d="M160 96l-1-17 13 12zM216 96l1-17-13 12zM147 129c10-13 27-12 41-2 14-10 31-11 41 2-1 13-16 17-41 17s-40-4-41-17z" />
      <ellipse cx="174" cy="114" rx="2.8" ry="5" fill="#4a3228" />
      <ellipse cx="202" cy="114" rx="2.8" ry="5" fill="#4a3228" />
      <ellipse cx="188" cy="122" rx="3.5" ry="2.5" fill="#4a3228" />
      <path {...ink} fill="none" d="M182 127q3 4 6 0 3 4 6 0" />

      <g fill="#ffab97" opacity="0.6">
        <ellipse cx="68" cy="91" rx="10" ry="6" />
        <ellipse cx="146" cy="91" rx="10" ry="6" />
        <ellipse cx="161" cy="125" rx="7" ry="4" />
        <ellipse cx="215" cy="125" rx="7" ry="4" />
      </g>
    </svg>
  )
}
`

fs.copyFileSync(path, 'Buddies-bold.backup.jsx')
fs.writeFileSync(path, code)
console.log('Done! Check it with npm run dev, then push.')
