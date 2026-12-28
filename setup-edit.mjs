// Edit published diaries. Run in your project folder: node setup-edit.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/pages/Read.jsx', 'src/pages/Write.jsx']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
if (fs.existsSync('backup-edit')) stop('Already set up. Nothing changed.')
let [read, write] = paths.map((p) => fs.readFileSync(p, 'utf8'))
if (!write.includes('useSearchParams')) stop('Run setup-tapday.mjs first.')

function swap(text, from, to) {
  if (!text.includes(from)) stop('Your files look different from expected. Nothing changed.')
  return text.replace(from, () => to)
}

// Reading page: show Edit only on your own entry
read = swap(read, 'const pictures = await links(data.photos)',
  'const pictures = await links(data.photos)\n        const { data: auth } = await supabase.auth.getSession()')
read = swap(read, 'setEntry({ ...data, pictures })', 'setEntry({ ...data, pictures, mine: data.user_id === auth.session.user.id })')
read = swap(read, '<Link to="/diary" className="font-extrabold">‹ Calendar</Link>', `<div className="flex items-center justify-between">
        <Link to="/diary" className="font-extrabold">‹ Calendar</Link>
        {entry.mine && (
          <Link to={'/write/' + entry.mood + '?date=' + entry.entry_date} className="rounded-full border-[1.5px] border-plum px-5 py-2 font-extrabold">Edit</Link>
        )}
      </div>`)

// Writing page: tap the face to change mood without losing your text
write = swap(write, "import Polaroid from '../components/Polaroid.jsx'",
  "import Polaroid from '../components/Polaroid.jsx'\nimport MoodPicker from '../components/MoodPicker.jsx'")
write = swap(write, 'const mood = moods.find((m) => m.id === moodId)', `const [moodPick, setMoodPick] = useState(moodId)
  const [picking, setPicking] = useState(false)
  const mood = moods.find((m) => m.id === moodPick)`)
write = swap(write, '<MoodFace mood={mood} className="w-24" />', `<button type="button" aria-label="Change mood" onClick={() => setPicking(true)}>
          <MoodFace mood={mood} className="w-24" />
        </button>
        {picking && (
          <MoodPicker onClose={() => setPicking(false)} onPick={(m) => { setMoodPick(m.id); setChanged(true); setPicking(false) }} />
        )}`)

fs.mkdirSync('backup-edit')
for (const p of paths) fs.copyFileSync(p, 'backup-edit/' + p.split('/').pop())
fs.writeFileSync(paths[0], read)
fs.writeFileSync(paths[1], write)
console.log('Done! Refresh your app.')
