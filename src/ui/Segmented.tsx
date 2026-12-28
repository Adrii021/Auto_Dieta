import { NavLink } from 'react-router'
import { cx } from './cx'

const item = 'flex min-h-11 flex-1 items-center justify-center rounded-control px-2 text-sm font-medium transition-colors'
const state = (active: boolean) => (active ? 'bg-surface text-text' : 'text-muted')

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-[14px] bg-fill p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(item, state(option.value === value))}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** Alimentos y Recetas son pantallas distintas que comparten pestañas. */
export function LibraryTabs() {
  return (
    <nav aria-label="Biblioteca" className="flex rounded-[14px] bg-fill p-0.5">
      {[
        { to: '/alimentos', label: 'Alimentos' },
        { to: '/recetas', label: 'Recetas' },
      ].map(({ to, label }) => (
        <NavLink key={to} to={to} replace className={({ isActive }) => cx(item, state(isActive))}>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
