import { useSyncExternalStore } from 'react'
import { supabase } from './supabase.js'

const listeners = new Set()
let pack = 'original'
try { pack = localStorage.getItem('mood-pack') || 'original' } catch { /* use original */ }

function show(next) {
  pack = next
  try { localStorage.setItem('mood-pack', next) } catch { /* fine without it */ }
  listeners.forEach((update) => update())
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (session) show(session.user.user_metadata.mood_pack || 'original')
})

export async function choosePack(next) {
  const before = pack
  show(next)
  const { error } = await supabase.auth.updateUser({ data: { mood_pack: next } })
  if (error) show(before)
  return error
}

export function usePack() {
  return useSyncExternalStore((update) => {
    listeners.add(update)
    return () => listeners.delete(update)
  }, () => pack)
}
