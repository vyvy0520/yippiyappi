// Our mood faces and colours in Records. Run: node setup-recordfaces.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const path = 'src/pages/Records.jsx'
if (!fs.existsSync(path)) stop('Run setup-records.mjs first, inside yippiyappi.')
if (fs.existsSync('Records.backup.jsx')) stop('Already set up. Nothing changed.')
const old = fs.readFileSync(path, 'utf8')
let code = old

function swap(from, to) {
  if (!from.test(code)) stop('Records.jsx looks different from expected. Nothing changed.')
  code = code.replace(from, () => to)
}

// Weekly list: tint each card with its mood colour
swap(/className="flex items-center gap-3 rounded-2xl bg-white p-3">/,
  `className="flex items-center gap-3 rounded-2xl p-3" style={{ background: find(e.mood).color + '55' }}>`)

// Calendar: show our faces, with a dot for each mood that day
swap(/\/\/ A day with several moods[\s\S]*?: <span key=\{date\} className=\{box \+ 'bg-white'\}>\{i \+ 1\}<\/span>/,
  `return list.length ? (
              <Link key={date} to={'/entry/' + list.at(-1).id} aria-label={date} className="flex flex-col items-center">
                <MoodFace mood={find(list.at(-1).mood)} className="w-full" />
                <span>{i + 1}</span>
                {list.length > 1 && (
                  <span className="flex flex-wrap justify-center gap-0.5">
                    {list.map((e) => <span key={e.id} className="size-1.5 rounded-full" style={{ background: find(e.mood).color }} />)}
                  </span>
                )}
              </Link>
            ) : (
              <span key={date} className="flex aspect-square items-center justify-center rounded-full border-2 border-lavender">{i + 1}</span>
            )`)

// Summary: face beside each count
swap(/>\{mood\.emoji\} \{mood\.label\} \{n\}<\/span>/,
  `><MoodFace mood={mood} className="mr-1 inline-block size-6 align-middle" />{mood.label} {n}</span>`)

// Lighter summary pills, so each face stands out
swap(/style=\{\{ background: mood\.color \}\}/, "style={{ background: mood.color + '55' }}")

fs.writeFileSync('Records.backup.jsx', old)
fs.writeFileSync(path, code)
console.log('Done! Refresh the Records tab.')
