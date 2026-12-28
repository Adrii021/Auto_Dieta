import { Apple, CalendarDays, ScanBarcode } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { readDestination, scanLink } from '@/lib/links'
import { cx } from '@/ui'

const itemClass = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-sm'

export function TabLayout() {
  const { pathname, search } = useLocation()
  // Escanear mirando otro día apunta en ese día
  const day = pathname === '/' ? readDestination(new URLSearchParams(search)).day : undefined
  const inLibrary = pathname.startsWith('/alimentos') || pathname.startsWith('/recetas')
  return (
    <>
      <Outlet />
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex max-w-120 items-center px-4 py-1">
          <NavLink to="/" end className={({ isActive }) => cx(itemClass, isActive ? 'text-accent' : 'text-muted')}>
            <CalendarDays size={22} aria-hidden />
            Hoy
          </NavLink>
          <NavLink
            to={scanLink({ day })}
            aria-label="Escanear"
            className="mx-4 flex h-14 w-20 items-center justify-center rounded-panel bg-accent text-on-accent transition-transform duration-150 active:scale-95"
          >
            <ScanBarcode size={28} aria-hidden />
          </NavLink>
          <NavLink to="/alimentos" className={cx(itemClass, inLibrary ? 'text-accent' : 'text-muted')}>
            <Apple size={22} aria-hidden />
            Alimentos
          </NavLink>
        </div>
      </nav>
    </>
  )
}
