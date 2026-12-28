import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import { cx } from './cx'

type Variant = 'primary' | 'secondary' | 'plain' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent',
  secondary: 'bg-fill text-text',
  plain: 'text-accent',
  danger: 'bg-fill text-danger',
}

const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-4 text-center font-medium ' +
  'transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100'

interface Look {
  variant?: Variant
  block?: boolean
  icon?: LucideIcon
}

export function Button({
  variant = 'primary',
  block,
  icon: Icon,
  busy,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ComponentProps<'button'> & Look & { busy?: boolean }) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cx(base, VARIANTS[variant], block && 'w-full', className)}
      {...props}
    >
      {busy ? <LoaderCircle size={20} className="animate-spin" aria-hidden /> : Icon && <Icon size={20} aria-hidden />}
      {children}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  block,
  icon: Icon,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & Look) {
  return (
    <Link className={cx(base, VARIANTS[variant], block && 'w-full', className)} {...props}>
      {Icon && <Icon size={20} aria-hidden />}
      {children}
    </Link>
  )
}

export function IconButton({
  icon: Icon,
  label,
  className,
  iconClassName,
  ...props
}: Omit<ComponentProps<'button'>, 'children'> & { icon: LucideIcon; label: string; iconClassName?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-control transition-opacity disabled:opacity-30',
        className,
      )}
      {...props}
    >
      <Icon size={22} aria-hidden className={iconClassName} />
    </button>
  )
}
