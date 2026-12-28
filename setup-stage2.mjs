// Emmo, Stage 2: design. Run from your project folder: node setup-stage2.mjs
import fs from 'node:fs'

if (!fs.existsSync('package.json') || !fs.existsSync('src')) {
  console.log('Wrong folder. Run this inside your yippiyappi folder.')
  process.exit(1)
}
if (fs.existsSync('backup-stage1')) {
  console.log('Stage 2 was already set up (backup-stage1 exists). Nothing changed.')
  process.exit(0)
}

const files = {}

files['src/index.css'] = `@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Nunito:wght@400;600;800&display=swap');
@import "tailwindcss";

/* Emmo colours and fonts. Use them as bg-cream, text-plum, font-title, etc. */
@theme {
  --color-cream: #fff8ee;
  --color-blush: #ffd6e4;
  --color-lavender: #e4d9fb;
  --color-sky: #d5ecfb;
  --color-plum: #4b3560;
  --color-rose: #b83d6f;
  --font-title: 'Fraunces', Georgia, serif;
  --font-body: 'Nunito', system-ui, sans-serif;
}

body {
  margin: 0;
  min-height: 100dvh;
  background: var(--color-cream);
  color: var(--color-plum);
  font-family: var(--font-body);
}

.page-in { animation: page-in 0.3s ease-out; }
@keyframes page-in { from { opacity: 0; transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) { .page-in { animation: none; } }
`

files['src/main.jsx'] = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
`

files['src/App.jsx'] = `import { Route, Routes, useLocation } from 'react-router'
import BottomNav from './components/BottomNav.jsx'
import Home from './pages/Home.jsx'
import Feed from './pages/Feed.jsx'
import MyDiary from './pages/MyDiary.jsx'
import Profile from './pages/Profile.jsx'

export default function App() {
  const { pathname } = useLocation()

  return (
    <div className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-32">
      <main key={pathname} className="page-in">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/diary" element={<MyDiary />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  )
}
`

files['src/components/Button.jsx'] = `export default function Button({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={'rounded-full bg-rose px-6 py-3 font-extrabold text-white shadow-lg shadow-rose/25 transition active:scale-95 focus-visible:outline-4 focus-visible:outline-plum ' + className}
      {...props}
    >
      {children}
    </button>
  )
}
`

files['src/components/Card.jsx'] = `export default function Card({ children, className = '' }) {
  return (
    <div className={'rounded-3xl bg-white p-6 shadow-lg shadow-plum/10 ' + className}>
      {children}
    </div>
  )
}
`

files['src/components/BottomNav.jsx'] = `import { NavLink } from 'react-router'

const tabs = [
  { to: '/', icon: '🏡', label: 'Home' },
  { to: '/feed', icon: '💌', label: 'Feed' },
  { to: '/diary', icon: '📔', label: 'My Diary' },
  { to: '/profile', icon: '🌷', label: 'Profile' },
]

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md justify-around rounded-t-3xl bg-white px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] shadow-[0_-4px_20px] shadow-plum/10">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            'flex w-20 flex-col items-center rounded-2xl py-2 text-xs font-extrabold transition-colors ' +
            (isActive ? 'bg-lavender' : '')
          }
        >
          <span aria-hidden="true" className="text-xl">{tab.icon}</span>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
`

files['src/pages/Home.jsx'] = `import { useState } from 'react'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

export default function Home() {
  const [showNote, setShowNote] = useState(false)
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="flex flex-col gap-8 text-center">
      <header>
        <h1 className="font-title text-4xl">Welcome to Emmo</h1>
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
`

const placeholder = (name, title, text) => `import Card from '../components/Card.jsx'

export default function ${name}() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-title text-3xl">${title}</h1>
      <Card>
        <p>${text}</p>
      </Card>
    </div>
  )
}
`

files['src/pages/Feed.jsx'] = placeholder('Feed', 'Our feed', 'Shared entries will appear here in Stage 7. 💌')
files['src/pages/MyDiary.jsx'] = placeholder('MyDiary', 'My diary', 'Your saved days will appear here in Stage 6. 📔')
files['src/pages/Profile.jsx'] = placeholder('Profile', 'Profile', 'Your picture and settings will appear here in Stage 8. 🌷')

// Back up anything we are about to change
fs.mkdirSync('backup-stage1')
for (const path of [...Object.keys(files), 'index.html']) {
  if (fs.existsSync(path)) fs.copyFileSync(path, 'backup-stage1/' + path.split('/').pop())
}

for (const [path, content] of Object.entries(files)) {
  fs.mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  fs.writeFileSync(path, content)
  console.log('Wrote ' + path)
}

// Small edits to index.html: iPhone notch support and the app name
const html = fs.readFileSync('index.html', 'utf8')
  .replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />')
  .replace(/<title>.*<\/title>/, '<title>Emmo</title>')
fs.writeFileSync('index.html', html)
console.log('Updated index.html')
console.log('Done! Now run: npm run dev')
