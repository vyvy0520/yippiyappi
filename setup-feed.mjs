// Friends feed. Run in your project folder: node setup-feed.mjs
import fs from 'node:fs'

const path = 'src/pages/Feed.jsx'
if (!fs.existsSync(path) || !fs.existsSync('src/lib/photos.js')) {
  console.log('Run this inside yippiyappi, after setup-photos.mjs.')
  process.exit(1)
}
if (fs.existsSync('Feed.backup.jsx')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}

const feed = `import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { links } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'

const grid = {
  backgroundImage: 'linear-gradient(#0000000d 1px, transparent 1px), linear-gradient(90deg, #0000000d 1px, transparent 1px)',
  backgroundSize: '24px 24px',
}

export default function Feed() {
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    async function load() {
      try {
        const entries = await supabase.from('entries').select('*').eq('is_shared', true)
          .order('entry_date', { ascending: false }).order('created_at', { ascending: false }).limit(30)
        if (entries.error) throw entries.error
        const people = await supabase.from('profiles').select('id, display_name')
        if (people.error) throw people.error
        const pictures = await links(entries.data.flatMap((e) => e.photos))
        if (!current) return
        setPosts(entries.data.map((e) => ({
          ...e,
          name: people.data.find((p) => p.id === e.user_id)?.display_name ?? 'Friend',
          pictures: pictures.filter((p) => e.photos.includes(p.path)),
        })))
      } catch (e) {
        if (current) setError('Could not load the feed: ' + e.message)
      }
    }
    load()
    return () => { current = false }
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-title text-3xl">Our feed</h1>
      {error && <p role="alert" className="text-rose">{error}</p>}
      {!posts && !error && <p className="text-center">Loading your days…</p>}
      {posts?.length === 0 && <p className="text-center">Nothing shared yet. 💌</p>}
      {posts?.map((post) => {
        const mood = moods.find((m) => m.id === post.mood)
        const date = new Date(post.entry_date + 'T12:00')
        const time = new Date(post.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        return (
          <article key={post.id} style={grid} className="border-2 border-plum bg-[#f7f5ec] p-5">
            <div className="flex items-start justify-between">
              <div className="w-20 text-center font-extrabold">
                <p className="border-b-2 border-plum pb-1">{date.toLocaleDateString('en-US', { weekday: 'short' })}.</p>
                <p className="pt-1">{date.getMonth() + 1}.{date.getDate()}</p>
              </div>
              <p className="text-right font-extrabold">🌷 {post.name}<br /><span className="text-xs font-normal">{time}</span></p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <MoodFace mood={mood} className="w-28" />
              <h2 className="bg-linear-to-t from-sky from-50% to-transparent to-50% px-5 text-2xl font-extrabold">{mood.label}</h2>
            </div>
            <p style={{ fontFamily: fonts[post.font]?.family }} className="mt-5 text-lg break-words whitespace-pre-wrap">{post.content}</p>
            {post.pictures.length > 0 && (
              <div className="mt-6 grid grid-cols-2 gap-5 px-2">
                {post.pictures.map((p) => <Polaroid key={p.path} src={p.url} />)}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
`

fs.copyFileSync(path, 'Feed.backup.jsx')
fs.writeFileSync(path, feed)
fs.writeFileSync('feed.sql', `-- Paste into Supabase: SQL Editor, then Run. Create BOTH users first.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30)
);
create table if not exists public.friendships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  primary key (user_id, friend_id)
);

-- Add a profile for each user, and connect them as friends
insert into public.profiles (id, display_name)
  select id, initcap(left(split_part(email, '@', 1), 30)) from auth.users
  on conflict (id) do nothing;
insert into public.friendships (user_id, friend_id)
  select a.id, b.id from public.profiles a, public.profiles b where a.id <> b.id
  on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
revoke all on public.profiles, public.friendships from anon, authenticated;
grant select on public.profiles, public.friendships to authenticated;

drop policy if exists "see my friendships" on public.friendships;
create policy "see my friendships" on public.friendships for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "see me and friends" on public.profiles;
create policy "see me and friends" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select friend_id from public.friendships where user_id = (select auth.uid())));

drop policy if exists "read friends shared" on public.entries;
create policy "read friends shared" on public.entries for select to authenticated
  using (is_shared and user_id in (select friend_id from public.friendships where user_id = (select auth.uid())));

drop policy if exists "see friends shared photos" on storage.objects;
create policy "see friends shared photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and exists (
    select 1 from public.entries e
    join public.friendships f on f.friend_id = e.user_id and f.user_id = (select auth.uid())
    where e.is_shared and objects.name = any (e.photos)
      and e.user_id::text = (storage.foldername(objects.name))[1]
  ));

notify pgrst, 'reload schema';

-- Check: you should see both names
select display_name from public.profiles;
`)
console.log('Done! Now run feed.sql in the Supabase SQL Editor.')
