import tailwindcss from '@tailwindcss/vite'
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
      workbox: { importScripts: ['push-sw.js'] },
      includeAssets: ['hehe.png'],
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
        icons: [{ src: 'hehe.png', sizes: '512x512', type: 'image/png' }],
      },
    }),
  ],
})
