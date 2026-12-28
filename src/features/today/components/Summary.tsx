import { useEffect, useRef, useState } from 'react'
import { formatGrams, formatKcal } from '@/domain/numbers'
import { remaining, type Macros } from '@/domain/nutrition'

const MACROS = [
  { key: 'protein', label: 'Proteínas', color: 'bg-protein' },
  { key: 'carbs', label: 'Carbos', color: 'bg-carbs' },
  { key: 'fat', label: 'Grasas', color: 'bg-fat' },
] as const

const DURATION = 250

/** La cifra va de un valor a otro en vez de saltar. */
function useAnimatedNumber(value: number): number {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    const instant = start === value || matchMedia('(prefers-reduced-motion: reduce)').matches
    const startedAt = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const progress = instant ? 1 : Math.min(1, Math.max(0, now - startedAt) / DURATION)
      from.current = start + (value - start) * (1 - (1 - progress) ** 3)
      setShown(from.current)
      if (progress < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])
  return shown
}

function Bar({ value, max, color, thick }: { value: number; max: number; color: string; thick?: boolean }) {
  const ratio = max > 0 ? Math.min(1, value / max) : value > 0 ? 1 : 0
  return (
    <div aria-hidden className={`overflow-hidden rounded-full bg-track ${thick ? 'h-2.5' : 'h-1.5'}`}>
      <div
        className={`h-full origin-left rounded-full transition-transform duration-250 ease-out ${color}`}
        style={{ transform: `translateX(${(ratio - 1) * 100}%)` }}
      />
    </div>
  )
}

export function Summary({ consumed, target }: { consumed: Macros; target: Macros | null }) {
  const left = target ? remaining(target.kcal, consumed.kcal) : consumed.kcal
  const shown = useAnimatedNumber(left)
  const over = target !== null && left < 0

  return (
    <section aria-label="Resumen del día" className="py-4">
      <div aria-hidden>
        <p className="text-muted">{target ? (over ? 'Vas' : 'Te faltan') : 'Llevas'}</p>
        <p className="leading-none">
          <span className="text-[56px] font-semibold tracking-tight">{formatKcal(Math.abs(shown))}</span>{' '}
          <span className="text-xl">{over ? 'kcal por encima' : 'kcal'}</span>
        </p>
      </div>
      {/* Para lectores de pantalla, el valor final sin la animación */}
      <p className="sr-only" aria-live="polite">
        {!target
          ? `Llevas ${formatKcal(consumed.kcal)} kcal`
          : over
            ? `${formatKcal(-left)} kcal por encima`
            : `Te faltan ${formatKcal(left)} kcal`}
      </p>
      <p className="mb-3 mt-2 text-sm text-muted">
        {target ? `${formatKcal(consumed.kcal)} de ${formatKcal(target.kcal)}` : 'Ese día aún no tenías objetivo'}
      </p>
      {target && <Bar value={consumed.kcal} max={target.kcal} color="bg-accent" thick />}

      <ul className="mt-6 space-y-4">
        {MACROS.map(({ key, label, color }) => {
          const macroLeft = target && remaining(target[key], consumed[key])
          return (
            <li key={key}>
              <div className="mb-1.5 flex items-baseline gap-2">
                <span className="flex-1">{label}</span>
                <span className="text-sm text-muted">
                  {formatGrams(consumed[key])}
                  {target && (
                    <>
                      <span aria-hidden>/</span>
                      <span className="sr-only"> de </span>
                      {formatGrams(target[key])}
                    </>
                  )}
                  {!target && ' g'}
                </span>
                {macroLeft !== null && (
                  <span className="min-w-16 text-right font-medium">
                    <span className="sr-only">{macroLeft < 0 ? 'Por encima, ' : 'Faltan '}</span>
                    <span aria-hidden>{Math.round(macroLeft) === 0 ? '' : macroLeft < 0 ? '+' : '−'}</span>
                    {formatGrams(Math.abs(macroLeft))} g
                  </span>
                )}
              </div>
              {target && <Bar value={consumed[key]} max={target[key]} color={color} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
