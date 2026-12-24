import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
  worker: { format: 'es' },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // .wasm is the database engine; without it the app cannot open offline.
      workbox: { globPatterns: ['**/*.{js,css,html,wasm,png,svg,ttf}'] },
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Credit Book',
        short_name: 'Credit Book',
        description: 'Track who owes you and who you owe.',
        display: 'standalone',
        theme_color: '#17365d',
        background_color: '#f7f9fc',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
