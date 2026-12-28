// Profile page. Run in your project folder: node setup-profile.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/pages/Profile.jsx', 'src/pages/Feed.jsx', 'src/pages/Login.jsx']
if (!paths.every((p) => fs.existsSync(p)) || !fs.existsSync('feed.sql')) stop('Run this inside yippiyappi, after setup-feed.mjs.')
if (fs.existsSync('backup-profile')) stop('Already set up. Nothing changed.')
const [, oldFeed, oldLogin] = paths.map((p) => fs.readFileSync(p, 'utf8'))

// Swap one piece of text, and stop safely if it is not there
function swap(text, from, to) {
  if (!text.includes(from)) stop('Your files look different from expected. Nothing changed.')
  return text.replace(from, () => to)
}

let feed = swap(oldFeed, "select('id, display_name')", "select('id, display_name, avatar_path')")
feed = swap(feed, 'links(entries.data.flatMap((e) => e.photos))',
  'links([...entries.data.flatMap((e) => e.photos), ...people.data.map((p) => p.avatar_path).filter(Boolean)])')
feed = swap(feed, '...e,', '...e,\n          avatar: pictures.find((x) => x.path === people.data.find((p) => p.id === e.user_id)?.avatar_path)?.url,')
feed = swap(feed, '🌷 {post.name}', "{post.avatar ? <img src={post.avatar} alt=\"\" className=\"mb-1 ml-auto size-12 rounded-full object-cover\" /> : '🌷 '}{post.name}")

// Remember the birthday in your private account details, so Profile can show it
const login = swap(oldLogin, 'if (error) {', 'if (!error) await supabase.auth.updateUser({ data: { birthday } })\n    if (error) {')

const profile = `import { useEffect, useState } from 'react'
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
`

fs.mkdirSync('backup-profile')
for (const p of paths) fs.copyFileSync(p, 'backup-profile/' + p.split('/').pop())
fs.writeFileSync('src/pages/Profile.jsx', profile)
fs.writeFileSync('src/pages/Feed.jsx', feed)
fs.writeFileSync('src/pages/Login.jsx', login)

fs.writeFileSync('profile.sql', `-- Paste into Supabase: SQL Editor, then Run
alter table public.profiles add column if not exists avatar_path text;

-- You may change only your own name and picture
grant update (display_name, avatar_path) on public.profiles to authenticated;
drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Friends may see each other's profile picture
drop policy if exists "see friends avatars" on storage.objects;
create policy "see friends avatars" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and exists (
    select 1 from public.profiles p
    join public.friendships f on f.friend_id = p.id and f.user_id = (select auth.uid())
    where p.avatar_path = objects.name and p.id::text = (storage.foldername(objects.name))[1]
  ));

notify pgrst, 'reload schema';
`)
console.log('Done! Now run profile.sql in the Supabase SQL Editor.')
