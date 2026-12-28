import { ChevronDown } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { cx } from './cx'

export const inputClass =
  'min-h-12 w-full rounded-control bg-surface px-3 text-base text-text placeholder:text-muted ' +
  'outline-offset-0 aria-invalid:outline-2 aria-invalid:outline-danger'

interface FieldProps extends ComponentProps<'input'> {
  label: string
  error?: string | undefined
  hint?: ReactNode
  /** Unidad visible a la derecha: g, kcal… */
  suffix?: string
  hideLabel?: boolean
  /** Etiqueta a la izquierda y campo a la derecha, como en la tabla de un envase. */
  inline?: boolean
}

export function Field({ label, error, hint, suffix, hideLabel, inline, className, id, ...props }: FieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = [error && `${inputId}-error`, hint && `${inputId}-hint`].filter(Boolean).join(' ')
  return (
    <div className={cx(inline && 'grid grid-cols-[1fr_8.5rem] items-center gap-x-3', className)}>
      <label
        htmlFor={inputId}
        className={hideLabel ? 'sr-only' : inline ? 'py-2' : 'mb-1 block text-sm text-muted'}
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cx(inputClass, suffix && 'pr-14')}
          {...props}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p id={`${inputId}-error`} className={cx('mt-1 text-sm text-danger', inline && 'col-span-2 text-right')}>
          {error}
        </p>
      )}
      {hint && (
        <div id={`${inputId}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </div>
      )}
    </div>
  )
}

/** Campo numérico: abre el teclado decimal y acepta coma y punto. */
export function NumberField(props: FieldProps) {
  return <Field inputMode="decimal" autoComplete="off" {...props} />
}

export function SelectField({
  label,
  hideLabel,
  className,
  children,
  ...props
}: ComponentProps<'select'> & { label: string; hideLabel?: boolean }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-sm text-muted'}>
        {label}
      </label>
      <div className="relative">
        <select id={id} className={cx(inputClass, 'appearance-none truncate pr-10')} {...props}>
          {children}
        </select>
        <ChevronDown
          size={20}
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-3 my-auto text-muted"
        />
      </div>
    </div>
  )
}
