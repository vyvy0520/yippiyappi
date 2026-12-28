// Run inside your project folder: node remove-pin.mjs
import fs from 'node:fs'

const path = 'src/pages/Login.jsx'
if (!fs.existsSync(path)) {
  console.log('Run this inside yippiyappi, after Stage 3.')
  process.exit(1)
}
const old = fs.readFileSync(path, 'utf8')
if (!old.includes('setPin')) {
  console.log('The PIN is already removed. Nothing changed.')
  process.exit(0)
}

const code = old
  .replace(/^.*const \[pin, setPin\].*\r?\n/m, '')
  .replace("password: birthday + ':' + pin,", 'password: birthday,')
  .replace(/\s*<label>\s*PIN[\s\S]*?<\/label>/, '')

if (/\bpin\b|setPin|PIN \(/.test(code)) {
  console.log('Login.jsx looks different from expected. Nothing changed.')
  process.exit(1)
}
fs.copyFileSync(path, 'Login-with-pin.backup.jsx')
fs.writeFileSync(path, code)
console.log('Done! The PIN is removed.')
