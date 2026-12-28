// Onboarding + YippiYappi wording. Run in your project folder: node setup-personality.mjs
import fs from 'node:fs'

const login = 'src/pages/Login.jsx'
if (!fs.existsSync(login) || !fs.existsSync('src/components/Buddies.jsx')) {
  console.log('Run setup-welcome.mjs first, inside yippiyappi.')
  process.exit(1)
}
if (fs.existsSync('backup-personality')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}
const old = fs.readFileSync(login, 'utf8')
const domain = old.match(/'(@[a-z0-9.-]+)'/)?.[1]
if (!domain) {
  console.log('Login.jsx looks different from expected. Nothing changed.')
  process.exit(1)
}
fs.mkdirSync('backup-personality')
const backup = (p) => fs.copyFileSync(p, 'backup-personality/' + p.split('/').pop())
backup(login)

fs.writeFileSync(login, `import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import Buddies from '../components/Buddies.jsx'

const field = 'block h-12 w-full min-w-0 max-w-full appearance-none rounded-full bg-[#e9e7e0] px-5 text-center text-base'
const words = [
  ['Welcome to YippiYappi ♡', 'A little place for our little feelings.'],
  ['Can you type your name right here', 'Pretty plwease ♡'],
  ['Just making sure it’s really you!', 'When’s your birthday? ♡'],
]

export default function Login() {
  // The welcome shows the first time only
  const [step, setStep] = useState(() => {
    try { return localStorage.getItem('seen-welcome') ? 1 : 0 } catch { return 0 }
  })
  const [name, setName] = useState('')
  const [birthday, setBirthday] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function next(event) {
    event.preventDefault()
    setError('')
    if (step < 2) {
      try { localStorage.setItem('seen-welcome', 'yes') } catch { /* fine without it */ }
      return setStep(step + 1)
    }
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: name.toLowerCase().replace(/[^a-z0-9]/g, '') + '${domain}',
      password: birthday,
    })
    if (!error) return
    setBusy(false)
    setError(error.code === 'invalid_credentials' ? 'Hmm, that’s not quite you… check your name and birthday?' : 'Oopsie, couldn’t get in: ' + error.message)
  }

  const ready = step === 0 || (step === 1 ? name.trim() : birthday)

  return (
    <form onSubmit={next} className="mx-auto flex min-h-dvh max-w-sm flex-col px-8 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center">
      <div className="h-10 text-left">
        {step > 0 && <button type="button" aria-label="Back" onClick={() => { setStep(step - 1); setError('') }} className="size-10 text-2xl">←</button>}
      </div>

      {/* The mascot sits outside the changing part, so it never moves */}
      <div className="flex h-48 items-center justify-center"><Buddies /></div>

      <div key={step} className="page-in mt-6 flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold">{words[step][0]}</h1>
        <p className="opacity-70">{words[step][1]}</p>
        {step === 1 && <input autoFocus aria-label="Your name" autoComplete="username" placeholder="Your name…" value={name} onChange={(e) => setName(e.target.value)} className={field + ' mt-3'} />}
        {step === 2 && (
          <div className="relative mt-3">
            <input type="date" aria-label="Your birthday..." value={birthday} onChange={(e) => setBirthday(e.target.value)} className={field} />
            {!birthday && <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-50">Your birthday…</span>}
          </div>
        )}
        {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      </div>

      <button type="submit" disabled={!ready || busy} className="mt-auto rounded-full bg-[#3a3448] py-4 font-extrabold text-white active:scale-95 disabled:opacity-40">
        {busy ? 'One sec…' : 'Next'}
      </button>
    </form>
  )
}
`)

// Small wording changes. Layout and buttons stay as they are.
const changes = {
  'src/components/MoodPicker.jsx': [[/How’s your day\?|Hi, how was your day\?/, 'How’s your little heart today?']],
  'src/pages/Write.jsx': [
    [/export default function Write\(\) \{/, `const hints = ['Wanna tell me about your day?', 'What’s going on in that little head of yours?', 'No pressure, just let it out…', 'Anything you’d like to get off your chest?']

export default function Write() {
  // A different gentle nudge each time you open the page
  const [hint] = useState(() => hints[Math.floor(Math.random() * hints.length)])`],
    [/placeholder="Write about your day…"/, 'placeholder={hint}'],
    [/Discard your changes\?/, 'Sooo, toss your little changes?'],
    [/Publishing…/, 'Tucking it in…'],
  ],
  'src/pages/Feed.jsx': [[/Loading your days…/, 'Peeking at their days…'], [/Nothing shared yet\. 💌/, 'Nothing here yet… just quiet little days ♡']],
  'src/pages/MyDiary.jsx': [[/Loading your days…/, 'Gathering your little days…']],
  'src/pages/Read.jsx': [[/Opening your days…/, 'Flipping to that page…']],
  'src/components/EntryMenu.jsx': [[/Delete this diary for good\?/, 'Wanna delete this one forever? It can’t come back.']],
}
for (const [file, list] of Object.entries(changes)) {
  if (!fs.existsSync(file)) continue
  backup(file)
  let code = fs.readFileSync(file, 'utf8')
  for (const [from, to] of list) {
    if (from.test(code)) code = code.replace(from, () => to)
    else console.log('Skipped one phrase in ' + file)
  }
  fs.writeFileSync(file, code)
}
console.log('Done! Check it with npm run dev.')
