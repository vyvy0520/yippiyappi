import { recall, useRemembered } from '../lib/memory.js'
import { disablePush, enablePush } from '../lib/push.js'
import PackPicker from '../components/PackPicker.jsx'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { supabase } from '../lib/supabase.js'
import { links, shrink } from '../lib/photos.js'

const card = 'rounded-2xl bg-white p-3 shadow-sm'

export default function Profile() {
  const navigate = useNavigate()
  const [me, setMe] = useRemembered('me')
  const [name, setName] = useState(() => recall('me')?.display_name ?? '')
  const [editing, setEditing] = useState(false)
  const [savedReminder, setReminder] = useRemembered('reminder')
  const reminder = savedReminder ?? { on: false, time: '21:00' }
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let current = true
    async function load() {
      try {
        const { data: auth, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        const { data, error } = await supabase.from('profiles').select('*').eq('id', auth.user.id).single()
        if (error) throw error
        const [picture] = await links(data.avatar_path ? [data.avatar_path] : [])
        if (!current) return
        setMe({ ...data, email: auth.user.email, url: picture?.url })
        setName(data.display_name)
        const info = auth.user.user_metadata
        setReminder({ on: info.reminder_on ?? false, time: info.reminder_time ?? '21:00' })
      } catch (e) {
        if (current) setMessage('Could not load your profile: ' + e.message)
      }
    }
    load()
    return () => { current = false }
  }, [])

  async function run(task) {
    setBusy(true)
    setMessage('')
    try {
      await task()
      setMessage('Saved ~')
    } catch (e) {
      setMessage('Not saved: ' + e.message)
    }
    setBusy(false)
  }

  async function updateProfile(changes) {
    const { error } = await supabase.from('profiles').update(changes).eq('id', me.id).select().single()
    if (error) throw error
  }

  const saveName = () => run(async () => {
    await updateProfile({ display_name: name.trim() })
    setMe({ ...me, display_name: name.trim() })
    setEditing(false)
  })

  function changePicture(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    run(async () => {
      const newPath = me.id + '/avatar-' + Date.now() + '.jpg'
      const { error } = await supabase.storage.from('photos').upload(newPath, await shrink(file), { contentType: 'image/jpeg' })
      if (error) throw error
      await updateProfile({ avatar_path: newPath })
      if (me.avatar_path) await supabase.storage.from('photos').remove([me.avatar_path])
      const [picture] = await links([newPath])
      setMe({ ...me, avatar_path: newPath, url: picture.url })
    })
  }

  // Saved in your account, so it is still there next time
  const saveReminder = (next) => {
    const before = reminder
    setReminder(next)
    run(async () => {
      if (next.on) {
        try {
          await enablePush()
        } catch (e) {
          setReminder(before)
          throw e
        }
      }
      const { error } = await supabase.auth.updateUser({
        data: { reminder_on: next.on, reminder_time: next.time, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
      })
      if (error) {
        setReminder(before)
        throw error
      }
    })
  }

  async function logout() {
    if (!window.confirm('Log out of YippiYappi?')) return
    await disablePush()
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) return setMessage('Could not log out: ' + error.message)
    navigate('/')
  }

  return (
    <div className="flex flex-col gap-3">
      <h1 className="page-title">Profile</h1>
      {message && <p role="status" className="text-center text-sm">{message}</p>}
      {me && (
        <>
          <div className="flex flex-col items-center gap-1">
            <div className="relative">
              {me.url
                ? <img src={me.url} alt="Your avatar" className="size-24 rounded-full object-cover" />
                : <span className="flex size-24 items-center justify-center rounded-full bg-blush text-4xl">🌷</span>}
              <button type="button" aria-label="Edit profile" aria-pressed={editing} onClick={() => { setEditing(!editing); setName(me.display_name) }}
                className="absolute right-0 bottom-0 flex size-9 items-center justify-center rounded-full border-[1.5px] border-plum bg-cream">✎</button>
            </div>
            <p className="text-xl font-extrabold">{me.display_name}</p>
            {editing && (
              <label className="cursor-pointer text-sm underline">
                Change photo
                <input type="file" accept="image/*" onChange={changePicture} disabled={busy} className="sr-only" />
              </label>
            )}
          </div>

          <section className={card}>
            <label className="text-sm font-extrabold">
              Name
              <div className="mt-1 flex gap-2">
                <input value={name} maxLength={30} readOnly={!editing} onChange={(e) => setName(e.target.value)}
                  className={'min-w-0 flex-1 rounded-xl px-3 py-1.5 text-base font-normal ' + (editing ? 'border-2 border-lavender' : 'bg-cream')} />
                {editing
                  ? <button type="button" disabled={busy || !name.trim()} onClick={saveName} className="rounded-xl bg-rose px-4 text-white disabled:opacity-40">Save</button>
                  : <button type="button" onClick={() => setEditing(true)} className="px-3 text-sm underline">Edit</button>}
              </div>
            </label>
          </section>

          <section className={card}>
            <label className="flex items-center justify-between font-extrabold">
              Daily reminder
              <input type="checkbox" role="switch" checked={reminder.on} disabled={busy} onChange={(e) => saveReminder({ ...reminder, on: e.target.checked })} className="peer sr-only" />
              <span aria-hidden="true" className="relative h-7 w-12 rounded-full bg-gray-300 transition peer-checked:bg-rose peer-focus-visible:outline-2 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
            </label>
            <label className="mt-2 flex items-center justify-between text-sm">
              Reminder time
              <input type="time" value={reminder.time} disabled={!reminder.on || busy} onChange={(e) => e.target.value && setReminder({ ...reminder, time: e.target.value })}
                onBlur={() => reminder.on && saveReminder(reminder)} className="rounded-xl bg-cream px-3 py-1 text-base disabled:opacity-40" />
            </label>
            <p className="mt-1 text-[11px] opacity-60">Add YippiYappi to your home screen, then switch this on ♡</p>
          </section>
        </>
      )}
      <PackPicker />
      <button type="button" onClick={logout} className={card + ' font-extrabold text-rose'}>Log out</button>
    </div>
  )
}
