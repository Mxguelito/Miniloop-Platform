
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['auralovi-horizontal-white.svg', 'auralovi-horizontal-black.svg', 'auralovi-symbol-white.svg', 'auralovi-symbol-black.svg', 'auralovi-logo-black.svg', 'auralovi-logo-white.svg', 'auralovi-app-180.png', 'auralovi-app-192.png', 'auralovi-app-512.png', 'auralovi-maskable-512.png'],
      manifest: {
        id: '/',
        name: 'AURALOVI - Tu barrio, más cerca',
        short_name: 'AURALOVI',
        description: 'Comprá, pedí y conectate con los servicios de tu comunidad.',
        theme_color: '#17122b',
        background_color: '#17122b',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/auralovi-app-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/auralovi-app-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/auralovi-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        navigateFallback: '/index.html',
        importScripts: ['push-notifications.js'],
      },
    }),
  ],
})
