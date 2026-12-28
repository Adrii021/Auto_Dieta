import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { ConfigErrorPage } from '@/app/ErrorPages'
import { createRouter, preloadScreens } from '@/app/router'
import { envResult } from '@/config/env'
import { startAuth } from '@/features/auth'
import { watchInstallPrompt, watchSystemTheme } from '@/features/settings'
import { syncOnlineState } from '@/lib/queryClient'
import '@/styles/index.css'

const container = document.getElementById('root')
if (!container) throw new Error('Falta #root')
const root = createRoot(container)

if (envResult.ok) {
  syncOnlineState()
  watchInstallPrompt()
  watchSystemTheme()
  startAuth()
  root.render(
    <StrictMode>
      <RouterProvider router={createRouter()} />
    </StrictMode>,
  )
  preloadScreens()
} else {
  root.render(<ConfigErrorPage invalid={envResult.invalid} />)
}
