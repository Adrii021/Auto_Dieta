import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { formatAmount, formatKcal } from '@/domain/numbers'
import { dayTotals, unitLabel, type Entry } from '@/features/diary'
import type { Meal } from '@/features/settings'
import { addLink, amountLink } from '@/lib/links'

const OVERLAY = { overlay: true }
const actionClass = 'inline-flex min-h-11 items-center gap-1 rounded-control text-accent'

interface MealSectionProps {
  meal: Meal
  day: string | undefined
  entries: readonly Entry[]
  /** Solo si ayer hubo algo que aún no está hoy. */
  onRepeat?: (() => void) | undefined
}

export function MealSection({ meal, day, entries, onRepeat }: MealSectionProps) {
  const add = !meal.archived_at && (
    <Link to={addLink({ day, meal: meal.id })} state={OVERLAY} className={actionClass}>
      <Plus size={18} aria-hidden /> Añadir<span className="sr-only"> a {meal.name}</span>
    </Link>
  )
  const repeat = onRepeat && (
    <button type="button" onClick={onRepeat} className={`${actionClass} text-left text-sm`}>
      Repetir la de ayer<span className="sr-only">: {meal.name}</span>
    </button>
  )

  if (entries.length === 0) {
    return (
      <section aria-label={meal.name} className="flex min-h-13 items-center gap-3 rounded-panel bg-surface px-4">
        <h2 className="min-w-0 flex-1 truncate font-medium">{meal.name}</h2>
        {repeat}
        {add}
      </section>
    )
  }

  return (
    <section aria-label={meal.name} className="rounded-panel bg-surface px-4 pb-1 pt-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 truncate font-medium">{meal.name}</h2>
        <p className="shrink-0 text-sm text-muted">{formatKcal(dayTotals(entries).total.kcal)} kcal</p>
      </div>
      <ul className="mt-1">
        {entries.map((entry) => (
          <li key={entry.id}>
            <Link
              to={amountLink({ entry: entry.id }, { day })}
              state={OVERLAY}
              className="flex min-h-11 items-center justify-between gap-3 py-1.5"
            >
              <span className="min-w-0 break-words">
                {entry.name}
                <span className="text-sm text-muted">
                  {' '}
                  · {formatAmount(entry.amount)} {unitLabel(entry.unit, entry.amount)}
                </span>
              </span>
              <span className="shrink-0">
                {formatKcal(entry.kcal)}
                <span className="sr-only"> kcal</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex justify-between gap-3">
        {add}
        {repeat}
      </div>
    </section>
  )
}
