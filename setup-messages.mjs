// New mood names + after-publish messages. Run: node setup-messages.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/data/moods.js', 'src/pages/Write.jsx']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
let [moods, write] = paths.map((p) => fs.readFileSync(p, 'utf8'))
if (write.includes('doneId')) stop('Already set up. Nothing changed.')

function swap(from, to) {
  const found = typeof from === 'string' ? write.includes(from) : from.test(write)
  if (!found) stop('Write.jsx looks different from expected. Nothing changed.')
  write = write.replace(from, to)
}

const names = {
  happy: 'Waku Waku', loved: 'Lovey dovey~', tired: 'Zzz', okay: 'No idea',
  sad: ':<', anxious: 'Haiza', angry: 'ANGY', calm: 'Peaceful',
}
for (const [id, name] of Object.entries(names))
  moods = moods.replace(new RegExp("(id: '" + id + "', label: ')[^']*'"), (_, start) => start + name + "'")

swap('export default function Write() {', () => `const goodbyes = {
  happy: 'Yippiiiiiiiii',
  loved: 'Is it because of {friend} that you feel lovey dovey? :D',
  tired: 'Maybe you need more sleep, or a cup of bbt',
  okay: 'Uhhh... I don’t even know how I feel today as well',
  sad: 'T_T things will get better soon',
  anxious: 'Everything everywhere all at once...?',
  angry: 'It’s ok, it’s fine, gwenchana',
  calm: 'You did good.',
}

export default function Write() {
  const [doneId, setDoneId] = useState('')
  const [friend, setFriend] = useState('your friend')`)

// After saving, stay here and show a message instead of opening the diary
swap("navigate('/entry/' + data.id)", () => `const { data: others } = await supabase.from('profiles').select('display_name').neq('id', auth.session.user.id).limit(1)
      if (others?.[0]) setFriend(others[0].display_name)
      setDoneId(data.id)`)
swap('function discard() {', () => "function discard() {\n    if (doneId) return navigate('/')")

swap(/const round = '[^']*'/, (line) => line + `
  // Published: only the two buttons, your mood and a little message
  if (doneId)
    return (
      <div className="flex flex-col gap-4">
        <div className="flex justify-between">
          <button type="button" aria-label="Back to calendar" onClick={() => navigate('/')} className={round + ' bg-white'}>✕</button>
          <button type="button" aria-label="Read my diary" onClick={() => navigate('/entry/' + doneId)} className={round + ' bg-rose text-white'}>✓</button>
        </div>
        <header className="flex flex-col items-center">
          <span><MoodFace mood={mood} className="w-24" /></span>
        </header>
        <p role="status" className="page-in text-center text-xl font-extrabold">{goodbyes[mood.id].replace('{friend}', friend)}</p>
      </div>
    )`)

fs.copyFileSync(paths[0], 'moods-before-names.backup.js')
fs.copyFileSync(paths[1], 'Write-before-messages.backup.jsx')
fs.writeFileSync(paths[0], moods)
fs.writeFileSync(paths[1], write)
console.log('Done! Refresh your app.')
