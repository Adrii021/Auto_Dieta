import type { DayKey } from './dates'

/** El objetivo que valía ese día: el último que ya había empezado. */
export function targetFor<T extends { effective_from: DayKey }>(history: readonly T[], day: DayKey): T | null {
  let found: T | null = null
  for (const target of history) {
    if (target.effective_from <= day && (!found || target.effective_from > found.effective_from)) found = target
  }
  return found
}
