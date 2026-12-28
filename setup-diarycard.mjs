// New look for the published page. Run in your project folder: node setup-diarycard.mjs
import fs from 'node:fs'

const path = 'src/pages/Read.jsx'
if (!fs.existsSync(path)) {
  console.log('Run this inside yippiyappi, after setup-photos.mjs.')
  process.exit(1)
}
if (fs.existsSync('Read.backup.jsx')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}

const view = `
  const date = new Date(entry.entry_date + 'T12:00')
  // Faint squared paper, like a notebook
  const grid = {
    backgroundImage: 'linear-gradient(#0000000d 1px, transparent 1px), linear-gradient(90deg, #0000000d 1px, transparent 1px)',
    backgroundSize: '24px 24px',
  }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/diary" className="font-extrabold">‹ Calendar</Link>
      <article style={grid} className="border-2 border-plum bg-[#f7f5ec] p-5">
        <div className="w-20 text-center font-extrabold">
          <p className="border-b-2 border-plum pb-1">{date.toLocaleDateString('en-US', { weekday: 'short' })}.</p>
          <p className="pt-1">{date.getMonth() + 1}.{date.getDate()}</p>
        </div>
        <div className="flex flex-col items-center gap-3">
          <MoodFace mood={mood} className="w-32" />
          <h1 className="bg-linear-to-t from-sky from-50% to-transparent to-50% px-5 text-2xl font-extrabold">{mood.label}</h1>
        </div>
        <p style={{ fontFamily: fonts[entry.font]?.family }} className="mt-6 text-lg break-words whitespace-pre-wrap">{entry.content}</p>
        {entry.pictures.length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-5 px-2">
            {entry.pictures.map((p) => <Polaroid key={p.path} src={p.url} />)}
          </div>
        )}
      </article>
    </div>
  )
}
`

const old = fs.readFileSync(path, 'utf8')
const start = old.search(/\n  return \(\s*<div/)
if (start === -1) {
  console.log('Read.jsx looks different from expected. Nothing changed.')
  process.exit(1)
}
const code = old.slice(0, start) + view
fs.copyFileSync(path, 'Read.backup.jsx')
fs.writeFileSync(path, code.replace(/import Card from .*\r?\n/, ''))
console.log('Done! Refresh your diary page.')
