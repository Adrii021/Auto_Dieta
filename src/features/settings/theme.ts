import { useState } from 'react'

export type Theme = 'system' | 'light' | 'dark'

/** La misma clave la lee index.html antes de pintar. */
const KEY = 'auto-dieta-theme'

function readTheme(): Theme {
  const value = localStorage.getItem(KEY)
  return value === 'light' || value === 'dark' ? value : 'system'
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'system') delete root.dataset.theme
  else root.dataset.theme = theme
  const color = getComputedStyle(root).getPropertyValue('--bg').trim()
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', color)
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState(readTheme)
  return [
    theme,
    (next) => {
      if (next === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, next)
      applyTheme(next)
      setTheme(next)
    },
  ]
}

/** Si el móvil cambia de tema con la app abierta, la barra del sistema también. */
export function watchSystemTheme() {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(readTheme()))
}
