import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  text: string
  action?: { label: string; run: () => void }
}

let current: Toast | null = null
let nextId = 1
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function update(toast: Toast | null) {
  current = toast
  listeners.forEach((notify) => notify())
}

export function dismissToast() {
  clearTimeout(timer)
  update(null)
}

/** Aviso breve. Con acción dura más, para dar tiempo a deshacer. */
export function showToast(text: string, action?: Toast['action']) {
  clearTimeout(timer)
  update({ id: nextId++, text, ...(action && { action }) })
  timer = setTimeout(dismissToast, action ? 7000 : 4000)
}

export function useToast(): Toast | null {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => current,
  )
}
