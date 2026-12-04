import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Der Basis-Pfad wird beim Build gesetzt. Auf GitHub Pages ist das der
// Repository-Name, z. B. /steuerfrei-at/. Lokal und auf einer eigenen Domain
// bleibt "/" der Standard.
const base = process.env.VITE_BASE || '/'

// PWA: Das Manifest liegt bewusst als eigene, gut lesbare Datei unter public/.
// Das Plugin erzeugt den Service Worker inklusive Precache-Liste für den Offline-Betrieb.
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: false,
      includeAssets: ['icons/*.png', 'icons/*.svg', 'manifest.json'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
})
