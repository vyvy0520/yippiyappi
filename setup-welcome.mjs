// New welcome screens. Run in your project folder: node setup-welcome.mjs
import fs from 'node:fs'

const path = 'src/pages/Login.jsx'
if (!fs.existsSync(path)) {
  console.log('Run this inside your yippiyappi folder.')
  process.exit(1)
}
if (fs.existsSync('Login-before-welcome.backup.jsx')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}
const old = fs.readFileSync(path, 'utf8')
// Keep the same hidden email ending your users already have
const domain = old.match(/'(@[a-z0-9.-]+)'/)?.[1]
if (!domain) {
  console.log('Login.jsx looks different from expected. Nothing changed.')
  process.exit(1)
}

const page = `import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import Buddies from '../components/Buddies.jsx'

const dark = 'bg-[#3a3448] text-white rounded-full font-extrabold active:scale-95 disabled:opacity-40'
const field = 'block h-12 w-full min-w-0 max-w-full appearance-none rounded-full bg-[#e9e7e0] px-5 text-center text-base'

export default function Login() {
  // The hello screen only shows the very first time on a device
  const [step, setStep] = useState(() => {
    try { return localStorage.getItem('seen-welcome') ? 1 : 0 } catch { return 0 }
  })
  const [name, setName] = useState('')
  const [birthday, setBirthday] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function next(event) {
    event?.preventDefault()
    setError('')
    try { localStorage.setItem('seen-welcome', 'yes') } catch { /* fine without it */ }
    setStep(step + 1)
  }

  async function logIn() {
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: name.toLowerCase().replace(/[^a-z0-9]/g, '') + '${domain}',
      password: birthday,
    })
    if (!error) return
    setBusy(false)
    setStep(1)
    setError(error.code === 'invalid_credentials' ? 'I couldn’t find you. Check your name and birthday.' : 'Could not log in: ' + error.message)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col px-8 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center">
      <div className="h-10 text-left">
        {step > 1 && <button type="button" aria-label="Back" onClick={() => setStep(step - 1)} className="size-10 text-2xl">←</button>}
      </div>

      {(step === 0 || step === 3) && (
        <div key={step} className="page-in flex flex-1 flex-col">
          <div className="mt-10"><Buddies /></div>
          <h1 className="mt-6 text-2xl font-extrabold">{step === 0 ? 'Hi there, we’re YippiYappi!' : 'All set'}</h1>
          <p className="mt-2 text-sm opacity-60">{step === 0 ? 'A gentle place to notice how you feel' : 'Ready when you are'}</p>
          <button type="button" disabled={busy} onClick={step === 0 ? next : logIn} className={dark + ' mt-auto py-4'}>
            {busy ? 'Opening…' : 'Start'}
          </button>
        </div>
      )}

      {(step === 1 || step === 2) && (
        // Kept near the top, so the phone keyboard does not cover it
        <form key={step} onSubmit={next} className="page-in mt-16 flex flex-col gap-5">
          <label htmlFor="answer" className="text-xl">
            {step === 1 ? <>Let’s get personal!<br />How should I call you?</> : 'When is your birthday?'}
          </label>
          {step === 1
            ? <input id="answer" autoFocus autoComplete="username" placeholder="Your name…" value={name} onChange={(e) => setName(e.target.value)} className={field} />
            : <input id="answer" type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} className={field} />}
          {error && <p role="alert" className="text-sm text-rose">{error}</p>}
          <button type="submit" aria-label="Continue" disabled={step === 1 ? !name.trim() : !birthday} className={dark + ' size-12 self-end text-xl'}>✓</button>
        </form>
      )}

      <div aria-hidden="true" className="mt-4 flex justify-center gap-1">
        {[0, 1, 2, 3].map((n) => <span key={n} className={'h-1.5 rounded-full ' + (n === step ? 'w-4 bg-[#3a3448]' : 'w-1.5 bg-gray-300')} />)}
      </div>
    </div>
  )
}
`

const buddies = `// A fox and a duck, shaped like soft dango, sitting together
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
`

fs.writeFileSync('Login-before-welcome.backup.jsx', old)
fs.writeFileSync('src/components/Buddies.jsx', buddies)
fs.writeFileSync(path, page)
console.log('Done! Check it with npm run dev, then push.')
