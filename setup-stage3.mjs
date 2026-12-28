// Emmo, Stage 3: login. Run from your project folder: node setup-stage3.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}

if (!fs.existsSync('src/pages/Profile.jsx')) stop('Run this inside yippiyappi, after Stage 2.')
if (!fs.existsSync('src/lib/supabase.js') || !fs.existsSync('.env.local')) stop('Run setup-supabase.mjs first.')
const env = fs.readFileSync('.env.local', 'utf8')
if (env.includes('paste-your')) stop('Open .env.local and paste your Project URL and publishable key first.')
if (env.includes('sb_secret_')) stop('STOP: .env.local has a SECRET key. Use the publishable key (sb_publishable_) instead.')
if (fs.existsSync('backup-stage2')) stop('Stage 3 was already set up (backup-stage2 exists). Nothing changed.')

const files = {}

files['src/App.jsx'] = `import { useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { supabase } from './lib/supabase.js'
import BottomNav from './components/BottomNav.jsx'
import Login from './pages/Login.jsx'
import Home from './pages/Home.jsx'
import Feed from './pages/Feed.jsx'
import MyDiary from './pages/MyDiary.jsx'
import Profile from './pages/Profile.jsx'

export default function App() {
  const { pathname } = useLocation()
  // undefined = still checking, null = logged out
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="p-10 text-center">Opening your diary… 🌙</p>
  if (!session) return <Login />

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

files['src/pages/Login.jsx'] = `import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

const field = 'mt-1 block w-full min-w-0 rounded-2xl border-2 border-lavender bg-white px-4 py-3 text-base focus:border-rose focus:outline-none'

export default function Login() {
  const [name, setName] = useState('')
  const [birthday, setBirthday] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    // Supabase checks these on its server. Nothing secret is stored in this code.
    const { error } = await supabase.auth.signInWithPassword({
      email: name.toLowerCase().replace(/[^a-z0-9]/g, '') + '@emmo.example.com',
      password: birthday + ':' + pin,
    })

    if (error) {
      if (error.code === 'invalid_credentials') setError('Those details don’t match. Please check and try again.')
      else if (error.status === 429) setError('Too many tries. Please wait a few minutes.')
      else setError('Could not log in: ' + error.message)
      setBusy(false)
    }
  }

  return (
    <div className="page-in mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-5 py-8">
      <header className="text-center">
        <p aria-hidden="true" className="text-5xl">🌙</p>
        <h1 className="font-title text-4xl">Emmo</h1>
        <p>Your little diary</p>
      </header>
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 font-extrabold">
          <label>
            Name
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" required />
          </label>
          <label>
            Birthday
            <input className={field} type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} required />
          </label>
          <label>
            PIN (6 digits)
            <input
              className={field}
              type="password"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {error && <p role="alert" className="text-rose">{error}</p>}
          <Button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</Button>
        </form>
      </Card>
    </div>
  )
}
`

files['src/pages/Profile.jsx'] = `import { supabase } from '../lib/supabase.js'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

export default function Profile() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-title text-3xl">Profile</h1>
      <Card className="flex flex-col items-center gap-4 text-center">
        <p>Your picture and settings will appear here in Stage 8. 🌷</p>
        <Button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Log out</Button>
      </Card>
    </div>
  )
}
`

fs.mkdirSync('backup-stage2')
for (const [path, content] of Object.entries(files)) {
  if (fs.existsSync(path)) fs.copyFileSync(path, 'backup-stage2/' + path.split('/').pop())
  fs.writeFileSync(path, content)
  console.log('Wrote ' + path)
}
console.log('Done! Now run: npm run dev')
