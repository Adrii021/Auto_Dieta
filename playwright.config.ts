import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
/** La misma subruta que en producción: así se detecta cualquier ruta absoluta mal puesta. */
const BASE = '/Auto_Dieta/'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['github']] : 'list',
  use: {
    ...devices['Pixel 7'],
    viewport: { width: 390, height: 844 },
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    baseURL: `http://localhost:${PORT}${BASE}`,
    // El service worker se saltaría las respuestas simuladas; el test de sin conexión lo activa
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite build --outDir dist-e2e --logLevel warn && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${BASE}`,
    reuseExistingServer: !process.env.CI,
    env: {
      VITE_BASE_PATH: BASE,
      VITE_SUPABASE_URL: 'https://supabase.test',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      VITE_ENABLE_EMAIL_FLOWS: 'false',
    },
  },
})
