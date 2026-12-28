import { QueryClient, onlineManager } from '@tanstack/react-query'
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client'
import { del, get, set } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { OfflineError } from './errors'

const DAY_MS = 24 * 60 * 60 * 1000
/** Por debajo de 24,8 días: setTimeout no admite más. */
export const CACHE_MAX_AGE = 20 * DAY_MS

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, gcTime: CACHE_MAX_AGE, retry: 1 },
      // Sin cola: si no hay red se avisa en vez de guardar más tarde
      mutations: { networkMode: 'always', retry: false },
    },
  })
}

const cacheKey = (userId: string) => `auto-dieta-cache:${userId}`
const WRITE_DELAY_MS = 1000
const active = new Map<string, () => void>()

/** Caché en IndexedDB, una por usuario. */
export function createUserPersister(userId: string): Persister {
  const key = cacheKey(userId)
  let latest: PersistedClient | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  // Sin IndexedDB (modo privado) la app funciona igual, solo que sin datos guardados
  const ignore = () => undefined

  const flush = () => {
    clearTimeout(timer)
    timer = undefined
    if (latest && !stopped) void set(key, latest).catch(ignore)
    latest = undefined
  }

  // La app puede cerrarse en cualquier momento: al irse a segundo plano se escribe ya
  const flushIfHidden = () => {
    if (document.visibilityState === 'hidden') flush()
  }
  const stop = () => {
    stopped = true
    clearTimeout(timer)
    removeEventListener('pagehide', flush)
    document.removeEventListener('visibilitychange', flushIfHidden)
  }

  return {
    persistClient: (client) => {
      if (stopped) return
      if (active.get(userId) !== stop) {
        active.set(userId, stop)
        addEventListener('pagehide', flush)
        document.addEventListener('visibilitychange', flushIfHidden)
      }
      latest = client
      timer ??= setTimeout(flush, WRITE_DELAY_MS)
    },
    restoreClient: () => get<PersistedClient>(key).catch(ignore),
    removeClient: () => del(key).catch(ignore),
  }
}

/** Antes de borrar para la escritura pendiente, que si no volvería a crear la caché. */
export function clearUserCache(userId: string): Promise<void> {
  active.get(userId)?.()
  active.delete(userId)
  return del(cacheKey(userId)).catch(() => undefined)
}

/** TanStack Query supone que hay red hasta que un evento diga lo contrario; al abrir sin conexión no lo hay. */
export function syncOnlineState(): void {
  onlineManager.setOnline(navigator.onLine)
}

export function assertOnline(): void {
  if (!onlineManager.isOnline()) throw new OfflineError()
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (notify) => onlineManager.subscribe(notify),
    () => onlineManager.isOnline(),
  )
}
