import { useState } from 'react'
import { choosePack, usePack } from '../lib/pack.js'

const packs = [['original', 'Original'], ['duck', 'Duck'], ['fox', 'Fox']]

export default function PackPicker() {
  const pack = usePack()
  const [error, setError] = useState('')

  return (
    <section className="rounded-2xl bg-white p-3 shadow-sm">
      <h2 className="mb-2 font-extrabold">Mood package</h2>
      <div className="grid grid-cols-3 gap-2">
        {packs.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={pack === id}
            onClick={async () => setError((await choosePack(id)) ? 'Oopsie, that didn’t save. Try again?' : '')}
            className={'flex flex-col items-center rounded-xl border-2 p-2 text-sm font-extrabold ' + (pack === id ? 'border-rose bg-sky' : 'border-transparent')}>
            {id === 'original'
              ? <span className="flex size-14 items-center justify-center text-4xl">😊</span>
              : <img src={'/moods/' + id + '-happy.webp'} alt="" className="size-14 object-contain" />}
            {label}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-rose">{error}</p>}
    </section>
  )
}
