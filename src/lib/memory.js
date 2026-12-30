import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

// Kept only while the app is open. Nothing private is written to the phone.
const memory = new Map()
let owner = null
supabase.auth.onAuthStateChange((_event, session) => {
  const id = session?.user.id ?? null
  if (id !== owner) memory.clear()
  owner = id
})

export const recall = (key) => memory.get(key)
export const remember = (key, value) => {
  memory.set(key, value)
  return value
}

export function useRemembered(key) {
  const [value, setValue] = useState(() => recall(key) ?? null)
  useEffect(() => {
    if (value !== null) remember(key, value)
  }, [key, value])
  return [value, setValue]
}
