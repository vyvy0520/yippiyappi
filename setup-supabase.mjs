// Run inside your project folder: node setup-supabase.mjs
import fs from 'node:fs'

if (!fs.existsSync('package.json')) {
  console.log('Wrong folder. Run this inside your yippiyappi folder.')
  process.exit(1)
}

// Creates a file only if it does not exist, so nothing is overwritten
function create(path, content) {
  if (fs.existsSync(path)) return console.log('Kept existing ' + path)
  fs.writeFileSync(path, content)
  console.log('Created ' + path)
}

fs.mkdirSync('src/lib', { recursive: true })

create('.env.local', `VITE_SUPABASE_URL=paste-your-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=paste-your-publishable-key
`)

create('src/lib/supabase.js', `import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
`)

// Make sure your keys file is never uploaded to GitHub
const ignore = fs.existsSync('.gitignore') ? fs.readFileSync('.gitignore', 'utf8') : ''
if (!/^(\*\.local|\.env\.local)\s*$/m.test(ignore)) {
  fs.appendFileSync('.gitignore', '\n.env.local\n')
  console.log('Added .env.local to .gitignore')
}
