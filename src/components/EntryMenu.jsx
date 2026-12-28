import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '../lib/supabase.js'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)
const item = 'flex w-full items-center gap-3 px-4 py-3 text-left active:bg-lavender'

export default function EntryMenu({ entry }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function remove() {
    if (!window.confirm('Wanna delete this one forever? It can’t come back.')) return
    setBusy(true)
    // .select() tells us a row was really deleted
    const { error } = await supabase.from('entries').delete().eq('id', entry.id).select().single()
    if (error) {
      setBusy(false)
      return window.alert('Could not delete: ' + error.message)
    }
    if (entry.photos.length) await supabase.storage.from('photos').remove(entry.photos)
    navigate('/')
  }

  return (
    <div className="relative">
      <button type="button" aria-label="More options" aria-expanded={open} onClick={() => setOpen(!open)} className="size-11 rounded-full text-2xl">⋯</button>
      {open && (
        <div className="absolute right-0 z-10 w-36 overflow-hidden rounded-xl border-[1.5px] border-plum bg-cream">
          <Link to={'/write/' + entry.mood + '?date=' + entry.entry_date + '&entry=' + entry.id} className={item}>
            <Icon d="M4 20l4-1 11-11-3-3L5 16zM14 7l3 3" />Edit
          </Link>
          <button type="button" onClick={remove} disabled={busy} className={item}>
            <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />{busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      )}
    </div>
  )
}
