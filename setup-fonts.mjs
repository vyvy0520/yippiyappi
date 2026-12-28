// Ten fonts and icon buttons. Run in your project folder: node setup-fonts.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const paths = ['src/pages/Write.jsx', 'src/data/fonts.js', 'src/index.css']
if (!paths.every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
if (fs.existsSync('backup-fonts')) stop('Already set up. Nothing changed.')
let [write, , css] = paths.map((p) => fs.readFileSync(p, 'utf8'))

function swap(from, to) {
  const found = typeof from === 'string' ? write.includes(from) : from.test(write)
  if (!found) stop('Write.jsx looks different from expected. Nothing changed.')
  write = write.replace(from, () => to)
}

// Remove the old font buttons and the old "Add photos" button
swap(/\s*<div className="flex flex-wrap justify-center gap-2">\s*\{Object\.entries\(fonts\)[\s\S]*?<\/div>/, '')
swap(/\s*\{status === 'ready' && photos\.length < 4 && \(\s*<label[\s\S]*?<\/label>\s*\)\}/, '')
swap("useState('soft')", "useState('opensans')")

// Two small icon buttons under the writing box
swap('<div className="grid grid-cols-2 gap-5 px-2">', `<div className="flex gap-3">
        {status === 'ready' && photos.length < 4 && (
          <label title="Add photo" className="flex size-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-plum">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v14H4zM4 17l5-5 4 4 3-3 4 4M15.5 9h.01" /></svg>
            <input type="file" accept="image/*" multiple aria-label="Add photo" onChange={addPhotos} className="sr-only" />
          </label>
        )}
        <div title="Change font" className="relative flex size-11 items-center justify-center rounded-full border-[1.5px] border-plum">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 18L8 6l5 12M5 14h6M15 12q5-3 5 2v4M20 15q-6 0-5 2t5 0" /></svg>
          {/* An invisible dropdown sits on top of the icon */}
          <select aria-label="Change font" value={font} disabled={status !== 'ready'} onChange={(e) => { setFont(e.target.value); setChanged(true) }}
            className="absolute inset-0 cursor-pointer text-base opacity-0">
            {Object.entries(fonts).filter(([id, f]) => !f.old || id === font).map(([id, f]) => <option key={id} value={id}>{f.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-5 px-2">`)

fs.mkdirSync('backup-fonts')
for (const p of paths) fs.copyFileSync(p, 'backup-fonts/' + p.split('/').pop())
fs.writeFileSync(paths[0], write)
fs.writeFileSync(paths[1], `// "old" fonts are kept so earlier diaries still look the same
export const fonts = {
  georgia: { label: 'Georgia', family: "Georgia, 'Gelasio', serif" },
  garamond: { label: 'Garamond', family: "'EB Garamond', serif" },
  baskerville: { label: 'Libre Baskerville', family: "'Libre Baskerville', serif" },
  opensans: { label: 'Open Sans', family: "'Open Sans', sans-serif" },
  roboto: { label: 'Roboto', family: "'Roboto', sans-serif" },
  atkinson: { label: 'Atkinson Hyperlegible', family: "'Atkinson Hyperlegible', sans-serif" },
  handwritten: { label: 'Caveat', family: "'Caveat', cursive" },
  neat: { label: 'Patrick Hand', family: "'Patrick Hand', cursive" },
  shadows: { label: 'Shadows Into Light', family: "'Shadows Into Light', cursive" },
  courier: { label: 'Courier Prime', family: "'Courier Prime', monospace" },
  soft: { label: 'Soft', family: "'Nunito', sans-serif", old: true },
  classic: { label: 'Classic', family: "'Fraunces', serif", old: true },
}
`)
fs.writeFileSync(paths[2], "@import url('https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible&family=Courier+Prime&family=EB+Garamond&family=Gelasio&family=Libre+Baskerville&family=Open+Sans&family=Roboto&family=Shadows+Into+Light&display=swap');\n" + css)
console.log('Done! Refresh your app.')
