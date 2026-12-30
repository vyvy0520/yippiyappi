import { useRemembered } from '../lib/memory.js'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { links } from '../lib/photos.js'
import { moods } from '../data/moods.js'
import { fonts } from '../data/fonts.js'
import { refreshPacks } from '../lib/pack.js'
import MoodFace from '../components/MoodFace.jsx'
import Polaroid from '../components/Polaroid.jsx'

const grid = {
  backgroundImage: 'linear-gradient(#0000000d 1px, transparent 1px), linear-gradient(90deg, #0000000d 1px, transparent 1px)',
  backgroundSize: '24px 24px',
}

export default function Feed() {
  const [posts, setPosts] = useRemembered('feed')
  const [error, setError] = useState('')
  const [friend, setFriend] = useRemembered('friend')

  useEffect(() => {
    let current = true
    async function load() {
      refreshPacks()
      try {
        const { data: auth } = await supabase.auth.getSession()
        const entries = await supabase.from('entries').select('*').eq('is_shared', true).neq('user_id', auth.session.user.id)
          .order('entry_date', { ascending: false }).order('created_at', { ascending: false }).limit(30)
        if (entries.error) throw entries.error
        const people = await supabase.from('profiles').select('id, display_name, avatar_path')
        if (people.error) throw people.error
        if (current) setFriend(people.data.find((p) => p.id !== auth.session.user.id)?.display_name ?? 'Friend')
        const pictures = await links([...entries.data.flatMap((e) => e.photos), ...people.data.map((p) => p.avatar_path).filter(Boolean)])
        if (!current) return
        setPosts(entries.data.map((e) => ({
          ...e,
          avatar: pictures.find((x) => x.path === people.data.find((p) => p.id === e.user_id)?.avatar_path)?.url,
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
      <h1 className="page-title">{friend ? friend + '’s Story' : 'Story'} <svg viewBox="0 0 24 24" className="inline size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 20C-3 11 5-1 12 7c7-8 15 4 0 13z" /></svg></h1>
      {error && <p role="alert" className="text-rose">{error}</p>}
      {!posts && !error && <p className="text-center">Peeking at their days…</p>}
      {posts?.length === 0 && <p className="text-center">Nothing here yet… just quiet little days ♡</p>}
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
              <p className="text-right font-extrabold">{post.avatar ? <img src={post.avatar} alt="" className="mb-1 ml-auto size-12 rounded-full object-cover" /> : '🌷 '}{post.name}<br /><span className="text-xs font-normal">{time}</span></p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <MoodFace owner={post.user_id} mood={mood} className="w-28" />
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
