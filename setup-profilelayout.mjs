// Compact Profile layout. Run: node setup-profilelayout.mjs
import fs from 'node:fs'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const path = 'src/pages/Profile.jsx'
if (!fs.existsSync(path)) stop('Run this inside your yippiyappi folder.')
const old = fs.readFileSync(path, 'utf8')
if (!old.includes('Daily reminder')) stop('Run setup-newprofile.mjs first.')
if (fs.existsSync('Profile-wide.backup.jsx')) stop('Already set up. Nothing changed.')
let code = old

function swap(from, to) {
  if (!code.includes(from)) stop('Profile.jsx looks different from expected. Nothing changed.')
  code = code.replaceAll(from, () => to)
}

// Header: left aligned and compact
swap('<div className="flex flex-col gap-4">', '<div className="flex flex-col gap-3">')
swap('text-center font-title text-3xl', 'text-left font-title text-2xl leading-none')
// Smaller avatar and tighter cards
swap('size-28', 'size-24')
swap('flex flex-col items-center gap-2', 'flex flex-col items-center gap-1')
swap("'rounded-2xl bg-white p-4 shadow-sm'", "'rounded-2xl bg-white p-3 shadow-sm'")
swap("'min-w-0 flex-1 rounded-xl px-3 py-2 ", "'min-w-0 flex-1 rounded-xl px-3 py-1.5 ")
swap('className="px-3 underline">Edit', 'className="px-3 text-sm underline">Edit')
swap('mt-3 flex items-center justify-between text-sm', 'mt-2 flex items-center justify-between text-sm')
swap('rounded-xl bg-cream px-3 py-2 text-base', 'rounded-xl bg-cream px-3 py-1 text-base')
swap('mt-2 text-xs opacity-60', 'mt-1 text-[11px] opacity-60')

// Remove the email from the page
const email = /\s*<p className="mt-4 text-sm font-extrabold">Email<\/p>\s*<p [^>]*>\{me\.email\}<\/p>/
if (!email.test(code)) stop('Profile.jsx looks different from expected. Nothing changed.')
code = code.replace(email, '')

fs.writeFileSync('Profile-wide.backup.jsx', old)
fs.writeFileSync(path, code)
console.log('Done! Refresh your Profile tab.')
