// Tap an empty day to write. Run in your project folder: node setup-tapday.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/pages/MyDiary.jsx', 'src/pages/Write.jsx']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
if (fs.existsSync('backup-tapday')) stop('Already set up. Nothing changed.')
let [diary, write] = paths.map((p) => fs.readFileSync(p, 'utf8'))

function swap(text, from, to) {
  if (!text.includes(from)) stop('Your files look different from expected. Nothing changed.')
  return text.replace(from, () => to)
}

const face = "import MoodFace from '../components/MoodFace.jsx'"
diary = swap(diary, face, face + "\nimport MoodPicker from '../components/MoodPicker.jsx'")
diary = swap(diary, 'const navigate = useNavigate()', "const navigate = useNavigate()\n  const [picking, setPicking] = useState('')")
diary = swap(diary, "onClick={() => (last ? navigate('/entry/' + last.id) : setSelected(date))}",
  `onClick={() => {
                setSelected(date)
                if (last) navigate('/entry/' + last.id)
                // An empty day that is not in the future opens the moods
                else if (entries && date <= key(new Date())) setPicking(date)
              }}`)
const loading = '{!entries && <p className="text-center">Loading your days…</p>}'
diary = swap(diary, loading, loading + `
      {picking && (
        <MoodPicker onClose={() => setPicking('')} onPick={(mood) => navigate('/write/' + mood.id + '?date=' + picking)} />
      )}`)

write = swap(write, 'useNavigate, useParams }', 'useNavigate, useParams, useSearchParams }')
write = swap(write, 'const [now] = useState(() => new Date())', `const [params] = useSearchParams()
  const [now] = useState(() => {
    // Use the tapped day, but never a future or broken date
    const picked = new Date(params.get('date') + 'T12:00')
    return params.get('date') && picked <= new Date() ? picked : new Date()
  })`)
// A day you tapped later than the current time today still counts as today
write = swap(write, "picked <= new Date()", "params.get('date') <= new Date().toLocaleDateString('en-CA')")

fs.mkdirSync('backup-tapday')
for (const p of paths) fs.copyFileSync(p, 'backup-tapday/' + p.split('/').pop())
fs.writeFileSync(paths[0], diary)
fs.writeFileSync(paths[1], write)
console.log('Done! Refresh your app.')
