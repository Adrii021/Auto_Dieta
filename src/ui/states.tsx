import { CircleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '@/lib/errors'
import { useOnline } from '@/lib/queryClient'
import { Button } from './Button'
import { cx } from './cx'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-control bg-fill', className)} />
}

export function Loading({ label = 'Cargando' }: { label?: string }) {
  return (
    <div role="status" className="space-y-3 py-4">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
      <p className="text-muted">{title}</p>
      {children}
    </div>
  )
}

export function Notice({
  tone = 'info',
  icon: Icon = CircleAlert,
  children,
}: {
  tone?: 'info' | 'error'
  icon?: LucideIcon
  children: ReactNode
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={cx('flex gap-2 rounded-control bg-fill p-3 text-sm', tone === 'error' && 'text-danger')}
    >
      <Icon size={18} aria-hidden className="mt-px shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export function FormError({ error }: { error: unknown }) {
  return error ? <Notice tone="error">{errorMessage(error)}</Notice> : null
}

/** Cuando no hay datos que enseñar: sin conexión o con un error que se puede reintentar. */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const online = useOnline()
  return (
    <Empty
      title={
        online
          ? 'No se han podido cargar tus datos. Vuelve a intentarlo.'
          : 'Estás sin conexión y aquí todavía no hay datos guardados.'
      }
    >
      <Button variant="secondary" onClick={onRetry}>
        Reintentar
      </Button>
    </Empty>
  )
}

interface QueryLike<T> {
  data: T | undefined
  isError: boolean
  isPaused: boolean
  refetch: () => unknown
}

/** Resuelve carga, error y sin conexión. Si ya hay datos se enseñan siempre, aunque falle la actualización. */
export function QueryView<T>({ query, children }: { query: QueryLike<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data)
  if (query.isError || query.isPaused) return <LoadFailed onRetry={() => void query.refetch()} />
  return <Loading />
}
