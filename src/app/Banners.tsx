import { WifiOff } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useAuth } from '@/features/auth'
import { useOnline } from '@/lib/queryClient'

const HOUR_MS = 60 * 60 * 1000

export function OfflineBanner() {
  const online = useOnline()
  const auth = useAuth()
  if (online) return null
  return (
    <p
      role="status"
      className="mx-auto flex max-w-120 items-center justify-center gap-2 bg-fill px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-sm"
    >
      <WifiOff size={16} aria-hidden className="shrink-0" />
      {auth.status === 'in' ? 'Sin conexión. Ves los últimos datos guardados.' : 'Sin conexión.'}
    </p>
  )
}

/** Hay versión nueva: se avisa y decide la persona, nunca se recarga por sorpresa. */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registration) => {
      if (registration) setInterval(() => void registration.update().catch(() => undefined), HOUR_MS)
    },
  })
  if (!needRefresh) return null
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-60 mx-auto flex max-w-120 items-center justify-between gap-3 rounded-b-panel bg-text px-4 py-1 text-bg"
    >
      Hay una actualización
      <button
        type="button"
        className="min-h-11 px-3 font-semibold underline underline-offset-4"
        onClick={() => void updateServiceWorker(true)}
      >
        Actualizar
      </button>
    </div>
  )
}
