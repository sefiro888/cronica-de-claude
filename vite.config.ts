import { execSync } from 'node:child_process'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { generatedPages } from './vite/generatedPages.ts'
import { KEPT, offlineList } from './vite/offlineList.ts'
import { readableText } from './vite/readableText.ts'

/** Fecha y commit de la compilación: con ellos se sabe qué versión tenía delante quien manda un informe. */
const appVersion = (): string => {
  const day = new Date().toISOString().slice(0, 10)
  try {
    return `${day} · ${execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()}`
  } catch {
    return day
  }
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  plugins: [
    react(),
    generatedPages(),
    offlineList(),
    VitePWA({
      registerType: 'autoUpdate',
      // El icono de commander ya sirve de logo; el manifest usa rutas
      // relativas (sin "/" inicial) para resolver bien tanto en local como
      // bajo el subdirectorio /magicfable/ de GitHub Pages.
      manifest: {
        id: '.',
        name: 'Crónicas del Nexo',
        short_name: 'Crónicas',
        description: 'Juego táctico de cartas: canaliza la Esencia, despliega tus cartas sobre un tablero 8×8 y quiebra el Nexo de tu rival.',
        lang: 'es',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#0b0e16',
        theme_color: '#0b0e16',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // El esqueleto (código, estilos y letra) se guarda al instalar. Las láminas
        // y el campo no: se guardan según se ven, o todos de golpe desde Ajustes →
        // «Jugar sin internet». La letra faltaba aquí y sin conexión salía otra.
        globPatterns: ['**/*.{js,css,html,woff2,wasm}', 'offline.json'],
        runtimeCaching: KEPT.map(({ cacheName, urlPattern, maxEntries }) => ({
          urlPattern,
          handler: 'CacheFirst' as const,
          // Sin `ignoreVary`, lo guardado al pedirlo de una forma no valía al pedirlo de otra: el fondo estaba en el aparato y el tablero no lo encontraba.
          options: { cacheName, matchOptions: { ignoreVary: true }, expiration: { maxEntries, maxAgeSeconds: 60 * 60 * 24 * 90 } },
        })),
      },
    }),
  ],
  css: { postcss: { plugins: [readableText()] } },
  build: { chunkSizeWarningLimit: 1_000 },
  server: { port: 4173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
    css: true,
    coverage: { reporter: ['text', 'html'] },
  },
})
