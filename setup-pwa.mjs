// Makes YippiYappi installable. Run in your project folder: node setup-pwa.mjs
import fs from 'node:fs'
import zlib from 'node:zlib'

if (!fs.existsSync('vite.config.js') || !fs.existsSync('index.html')) {
  console.log('Run this inside your yippiyappi folder.')
  process.exit(1)
}
if (fs.existsSync('vite.config.backup.js')) {
  console.log('Already set up. Nothing changed.')
  process.exit(0)
}

// ---- Draw the app icon (a happy YippiYappi face) and save it as PNG ----
function crc(buffer) {
  let c = ~0
  for (const byte of buffer) {
    c ^= byte
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const size = Buffer.alloc(4)
  const check = Buffer.alloc(4)
  size.writeUInt32BE(data.length)
  check.writeUInt32BE(crc(body))
  return Buffer.concat([size, body, check])
}
function colour(x, y) {
  const near = (cx, cy, r) => Math.hypot(x - cx, y - cy) < r
  const smile = Math.hypot(x - 50, y - 50)
  if (near(40, 46, 3.5) || near(60, 46, 3.5) || (smile > 11 && smile < 15 && y > 55)) return [58, 58, 58]
  if (near(32, 57, 4.5) || near(68, 57, 4.5)) return [244, 150, 140]
  if (near(50, 51, 32)) return [255, 216, 107]
  return [244, 243, 236]
}
function png(size) {
  const rows = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Average 4 points per pixel for smooth edges
      const sum = [0, 0, 0]
      for (const dx of [0.25, 0.75]) for (const dy of [0.25, 0.75])
        colour(((x + dx) / size) * 100, ((y + dy) / size) * 100).forEach((v, i) => (sum[i] += v / 4))
      rows.set(sum.map(Math.round), y * (size * 3 + 1) + 1 + x * 3)
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header.set([8, 2], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}
fs.mkdirSync('public', { recursive: true })
for (const [name, size] of [['pwa-192.png', 192], ['pwa-512.png', 512], ['apple-touch-icon.png', 180]])
  fs.writeFileSync('public/' + name, png(size))

// ---- Settings ----
fs.copyFileSync('vite.config.js', 'vite.config.backup.js')
fs.writeFileSync('vite.config.js', `import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      // Only the app's own files are saved on the phone.
      // Diaries, photos and logins from Supabase are never cached here.
      manifest: {
        name: 'YippiYappi',
        short_name: 'YippiYappi',
        description: 'Our little diary',
        start_url: '/',
        display: 'standalone',
        background_color: '#f4f3ec',
        theme_color: '#f4f3ec',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
`)

let html = fs.readFileSync('index.html', 'utf8')
if (!html.includes('apple-touch-icon')) {
  html = html.replace('</head>', `  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="theme-color" content="#f4f3ec" />
    <meta name="apple-mobile-web-app-title" content="YippiYappi" />
  </head>`)
  fs.writeFileSync('index.html', html)
}
console.log('Done! Now run: npm run build')
