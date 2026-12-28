import { ArrowLeft } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { APP_NAME } from '@/config/app'
import { IconButton } from './Button'
import { cx } from './cx'

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`
  }, [title])
}

/** Vuelve atrás; si la pantalla se abrió directamente, va a `fallback`. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return () => void (key === 'default' ? navigate(fallback, { replace: true }) : navigate(-1))
}

interface ScreenProps {
  title: string
  back?: string
  /** Sustituye a volver atrás en las pantallas que no son una ruta. */
  onBack?: () => void
  actions?: ReactNode
  /** Con barra de navegación debajo. */
  tabs?: boolean
  children: ReactNode
}

export function Screen({ title, back, onBack, actions, tabs, children }: ScreenProps) {
  useTitle(title)
  const goBack = useGoBack(back ?? '/')
  return (
    <main
      className={cx(
        'mx-auto flex min-h-dvh max-w-120 flex-col px-4 pt-[env(safe-area-inset-top)]',
        tabs ? 'pb-[calc(6rem+env(safe-area-inset-bottom))]' : 'pb-[max(1.5rem,env(safe-area-inset-bottom))]',
      )}
    >
      <header className="flex min-h-14 items-center gap-1">
        {(back || onBack) && <IconButton icon={ArrowLeft} label="Volver" onClick={onBack ?? goBack} className="-ml-3" />}
        <h1 className="min-w-0 flex-1 truncate text-[22px] font-semibold">{title}</h1>
        {actions}
      </header>
      {children}
    </main>
  )
}
