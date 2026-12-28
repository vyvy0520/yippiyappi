// Calm notebook theme. Run in your project folder: node setup-theme.mjs
import fs from 'node:fs'

const cssPath = 'src/index.css'
if (!fs.existsSync(cssPath)) {
  console.log('Run this inside your yippiyappi folder.')
  process.exit(1)
}
const css = fs.readFileSync(cssPath, 'utf8')
if (css.includes('notebook theme')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}
fs.writeFileSync('index.before-theme.css', css)

// These rules come last, so they replace the old pink colours
fs.writeFileSync(cssPath, css + `
/* notebook theme */
:root {
  --color-cream: #f4f3ec;
  --color-plum: #3a3a3a;
  --color-rose: #4a7fc4;
  --color-blush: #fbe3df;
  --color-lavender: #e6e3d6;
  --color-sky: #cfe0f3;
  --font-title: 'Nunito', system-ui, sans-serif;
}
body {
  background-image: linear-gradient(#0000000a 1px, transparent 1px), linear-gradient(90deg, #0000000a 1px, transparent 1px);
  background-size: 24px 24px;
}
/* A highlighter stripe under page titles */
h1.font-title {
  font-weight: 800;
  text-decoration: underline var(--color-sky) 0.4em;
  text-underline-offset: -0.1em;
}
/* Light bottom bar with a charcoal plus button */
nav { background: #fbfaf5 !important; border-top: 1.5px solid #e2dfd3; }
nav a { color: #a5a298 !important; }
nav a[aria-current='page'] { color: #3a3a3a !important; }
nav button { background: #3a3a3a !important; color: #fff !important; border-color: #fbfaf5 !important; }
`)

// The Stats page has a few colours written directly inside it
const stats = 'src/pages/Trends.jsx'
if (fs.existsSync(stats)) {
  const code = fs.readFileSync(stats, 'utf8')
  fs.writeFileSync('Trends.before-theme.jsx', code)
  fs.writeFileSync(stats, code.replaceAll('#b83d6f', '#4a7fc4').replaceAll('#fff8ee', '#f4f3ec'))
}
console.log('Done! Refresh your app.')
