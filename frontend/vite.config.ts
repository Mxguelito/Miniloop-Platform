
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['miniloop-app-180.png', 'miniloop-app-192.png', 'miniloop-app-512.png', 'miniloop-maskable-512.png'],
      manifest: {
        id: '/',
        name: 'MiniLoop - Tu barrio, más cerca',
        short_name: 'MiniLoop',
        description: 'Comprá, pedí y conectate con los servicios de tu comunidad.',
        theme_color: '#17122b',
        background_color: '#17122b',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/miniloop-app-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/miniloop-app-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/miniloop-maskable-512.png',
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
