import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { links, shrink } from '../lib/photos.js'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'

function Avatar({ url, className }) {
  return url
    ? <img src={url} alt="Profile picture" className={'rounded-full object-cover ' + className} />
    : <span className={'flex items-center justify-center rounded-full bg-blush text-3xl ' + className}>🌷</span>
}

export default function Profile() {
  const [me, setMe] = useState(null)
  const [friends, setFriends] = useState([])
  const [name, setName] = useState('')
  const [birthday, setBirthday] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let current = true
    async function load() {
      try {
        const { data: auth } = await supabase.auth.getSession()
        const { data, error } = await supabase.from('profiles').select('*')
        if (error) throw error
        const pictures = await links(data.map((p) => p.avatar_path).filter(Boolean))
        const people = data.map((p) => ({ ...p, url: pictures.find((x) => x.path === p.avatar_path)?.url }))
        if (!current) return
        const mine = people.find((p) => p.id === auth.session.user.id)
        setMe(mine)
        setName(mine.display_name)
        setFriends(people.filter((p) => p.id !== mine.id))
        setBirthday(auth.session.user.user_metadata.birthday ?? '')
      } catch (e) {
        if (current) setMessage('Could not load your profile: ' + e.message)
      }
    }
    load()
    return () => { current = false }
  }, [version])

  // Saves changes to your own profile row
  async function update(changes) {
    const { error } = await supabase.from('profiles').update(changes).eq('id', me.id).select().single()
    if (error) throw error
  }

  async function run(task) {
    setBusy(true)
    setMessage('')
    try {
      await task()
      setMessage('Saved 🌷')
      setVersion((v) => v + 1)
    } catch (e) {
      setMessage('Not saved: ' + e.message)
    }
    setBusy(false)
  }

  function changePicture(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    run(async () => {
      const path = me.id + '/avatar-' + Date.now() + '.jpg'
      const { error } = await supabase.storage.from('photos').upload(path, await shrink(file), { contentType: 'image/jpeg' })
      if (error) throw error
      await update({ avatar_path: path })
      if (me.avatar_path) await supabase.storage.from('photos').remove([me.avatar_path])
    })
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-title text-3xl">Profile</h1>
      {message && <p role="status" className="text-center">{message}</p>}
      {me && (
        <>
          <Card className="flex flex-col items-center gap-4">
            <Avatar url={me.url} className="size-28" />
            <label className="cursor-pointer rounded-full bg-sky px-5 py-2 font-extrabold">
              Change picture
              <input type="file" accept="image/*" onChange={changePicture} disabled={busy} className="sr-only" />
            </label>
            <label className="w-full font-extrabold">
              Username
              <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-2xl border-2 border-lavender px-4 py-3 text-base" />
            </label>
            <Button disabled={busy || !name.trim()} onClick={() => run(() => update({ display_name: name.trim() }))}>Save name</Button>
            <p>🔒 Birthday: {birthday ? new Date(birthday + 'T12:00').toLocaleDateString(undefined, { dateStyle: 'long' }) : 'log out and in once to show it'}</p>
          </Card>
          <Card>
            <h2 className="mb-3 font-title text-xl">Friends</h2>
            {friends.length === 0 && <p>No friends connected yet.</p>}
            {friends.map((f) => (
              <p key={f.id} className="flex items-center gap-3 font-extrabold">
                <Avatar url={f.url} className="size-12" />
                {f.display_name}
              </p>
            ))}
          </Card>
        </>
      )}
      <Button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Log out</Button>
    </div>
  )
}
