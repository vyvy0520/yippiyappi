import { useSyncExternalStore } from 'react'
import { supabase } from './supabase.js'

// Everyone's chosen package, by user id
let packs = {}
let me = null
const listeners = new Set()
const tell = () => listeners.forEach((update) => update())

export async function refreshPacks() {
  const { data } = await supabase.from('profiles').select('id, mood_pack')
  if (!data) return
  packs = Object.fromEntries(data.map((p) => [p.id, p.mood_pack]))
  tell()
}

supabase.auth.onAuthStateChange((_event, session) => {
  me = session?.user.id ?? null
  if (!me) packs = {}
  // Wait a moment before asking the database, as Supabase recommends
  else setTimeout(refreshPacks, 0)
})

export async function choosePack(next) {
  const { error } = await supabase.from('profiles').update({ mood_pack: next }).eq('id', me).select().single()
  if (!error) {
    packs = { ...packs, [me]: next }
    tell()
  }
  return error
}

// No owner means "mine"
export function usePack(owner) {
  return useSyncExternalStore((update) => {
    listeners.add(update)
    return () => listeners.delete(update)
  }, () => packs[owner ?? me] ?? 'original')
}
