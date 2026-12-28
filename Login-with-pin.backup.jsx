import { useState } from 'react'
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
