import { useSyncExternalStore } from 'react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function update(event: InstallPromptEvent | null) {
  deferred = event
  listeners.forEach((notify) => notify())
}

/** El navegador avisa una sola vez y pronto, así que se escucha desde el arranque. */
export function watchInstallPrompt() {
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    update(event as InstallPromptEvent)
  })
  addEventListener('appinstalled', () => update(null))
}

export type InstallState = 'installed' | 'promptable' | 'ios' | 'manual'

const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true)

const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)

export function useInstall(): { state: InstallState; install: () => void } {
  const event = useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => deferred,
  )
  return {
    state: isInstalled() ? 'installed' : event ? 'promptable' : isIos() ? 'ios' : 'manual',
    install: () => {
      void event?.prompt()
      update(null)
    },
  }
}
