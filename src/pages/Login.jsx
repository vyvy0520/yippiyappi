import { useCallback, useState } from 'react'
import Splash from '../components/Splash.jsx'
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
      email: name.toLowerCase().replace(/[^a-z0-9]/g, '') + '@yippiyappi.example.com',
      password: birthday,
    })
    if (!error) return
    setBusy(false)
    setError(error.code === 'invalid_credentials' ? 'Hmm, that’s not quite you… check your name and birthday?' : 'Oopsie, couldn’t get in: ' + error.message)
  }

  const [splash, setSplash] = useState(step === 0)
  const endSplash = useCallback(() => setSplash(false), [])
  if (splash) return <Splash onDone={endSplash} />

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
            <input type="date" aria-label="Your birthday" value={birthday} onChange={(e) => setBirthday(e.target.value)} className={field + (birthday ? '' : ' peer text-transparent focus:text-plum')} />
            {!birthday && <span className="pointer-events-none peer-focus:hidden absolute inset-0 flex items-center justify-center opacity-50">Your birthday…</span>}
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
