import { useState } from 'react'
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
      email: name.toLowerCase().replace(/[^a-z0-9]/g, '') + '@yippiyappi.example.com',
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
