import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { APP_DESCRIPTION, APP_NAME } from './src/config/app.ts'

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string }

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url))

export default defineConfig(({ mode }) => {
  const base = loadEnv(mode, process.cwd(), 'VITE_').VITE_BASE_PATH || '/'

  return {
    base,
    define: { __APP_VERSION__: JSON.stringify(version) },
    resolve: {
      alias: {
        '@supabase/realtime-js': src('lib/realtimeStub.ts'),
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      // La cámara exige HTTPS también en la red local
      mode === 'phone' && basicSsl(),
      {
        name: 'app-name',
        transformIndexHtml: (html: string) =>
          html.replaceAll('%APP_NAME%', APP_NAME).replaceAll('%APP_DESCRIPTION%', APP_DESCRIPTION),
      },
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
        manifest: {
          id: base,
          name: APP_NAME,
          short_name: APP_NAME,
          description: APP_DESCRIPTION,
          lang: 'es-ES',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#F6F7F9',
          theme_color: '#F6F7F9',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        // Solo archivos de la app. Nunca respuestas de Supabase ni de Open Food Facts.
        workbox: { globPatterns: ['**/*.{js,css,html,woff2,wasm}'], runtimeCaching: [] },
      }),
    ],
    build: { chunkSizeWarningLimit: 700 },
    test: {
      globals: true,
      setupFiles: ['./tests/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'tests/db/**/*.test.ts'],
      environment: 'node',
      env: { TZ: 'Europe/Madrid' },
    },
  }
})
