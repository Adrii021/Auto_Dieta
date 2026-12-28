import { useSyncExternalStore } from 'react'
import { toDayKey } from '@/domain/dates'

/** El día de hoy, al tanto de la medianoche aunque la app se quede abierta. */
export function useToday(): string {
  return useSyncExternalStore(
    (notify) => {
      const timer = setInterval(notify, 30_000)
      document.addEventListener('visibilitychange', notify)
      return () => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', notify)
      }
    },
    () => toDayKey(),
  )
}
