// Minimal buttons. Run in your project folder: node setup-minimal.mjs
import fs from 'node:fs'

const path = 'src/App.jsx'
if (!fs.existsSync(path)) {
  console.log('Run this inside your yippiyappi folder.')
  process.exit(1)
}
let code = fs.readFileSync(path, 'utf8')
if (code.includes('function Icon(')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}

function swap(from, to) {
  if (!code.includes(from)) {
    console.log('App.jsx looks different from expected. Nothing changed.')
    process.exit(1)
  }
  code = code.replace(from, () => to)
}

// Simple line drawings for the three buttons
swap('const round =', `function Icon({ d, className = 'size-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const round =`)
swap("'flex size-12 items-center justify-center rounded-full bg-white text-2xl shadow-lg shadow-plum/20'",
  "'flex size-12 items-center justify-center rounded-full text-plum active:bg-lavender'")
swap('>🌷</Link>', '><Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5" /></Link>')
swap('>💌</Link>', '><Icon d="M4 6h16v12H4zM4 7l8 6 8-6" /></Link>')
swap('className="size-20 rounded-full bg-rose text-4xl text-white shadow-lg shadow-rose/40 active:scale-95">＋</button>',
  'className="flex size-16 items-center justify-center rounded-full border-[1.5px] border-plum bg-cream active:scale-95"><Icon className="size-8" d="M12 5v14M5 12h14" /></button>')

fs.copyFileSync(path, 'App.backup.jsx')
fs.writeFileSync(path, code)
console.log('Done! Refresh your app.')
