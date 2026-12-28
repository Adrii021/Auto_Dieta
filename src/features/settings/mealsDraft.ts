import type { Tables } from '@/lib/database.types'

export type Meal = Tables<'meals'>
/** Una comida mientras se edita. La hora vacía significa "sin hora". */
export interface MealDraft {
  id: string
  name: string
  time: string
}

export const MAX_MEALS = 10
export const MAX_MEAL_NAME = 30

export const newMeal = (name = '', time = ''): MealDraft => ({ id: crypto.randomUUID(), name, time })

export const defaultMeals = (): MealDraft[] => [
  newMeal('Desayuno', '08:00'),
  newMeal('Almuerzo', '11:00'),
  newMeal('Comida', '14:30'),
  newMeal('Merienda', '18:00'),
  newMeal('Cena', '21:00'),
]

export const toDrafts = (meals: readonly Meal[]): MealDraft[] =>
  meals.map(({ id, name, usual_time }) => ({ id, name, time: usual_time?.slice(0, 5) ?? '' }))

export function move<T>(list: readonly T[], index: number, step: -1 | 1): T[] {
  const next = [...list]
  const [item] = next.splice(index, 1)
  if (item === undefined || index + step < 0 || index + step >= list.length) return [...list]
  next.splice(index + step, 0, item)
  return next
}

/** Errores por id. Vacío si todo está bien. */
export function validateMeals(meals: readonly MealDraft[]): Record<string, string> {
  const errors: Record<string, string> = {}
  const seen = new Set<string>()
  for (const { id, name } of meals) {
    const key = name.trim().toLowerCase()
    if (!key) errors[id] = 'Ponle un nombre'
    else if (key.length > MAX_MEAL_NAME) errors[id] = `Como mucho ${MAX_MEAL_NAME} letras`
    else if (seen.has(key)) errors[id] = 'Ya hay otra comida con ese nombre'
    seen.add(key)
  }
  return errors
}

export type MealRow = Pick<Meal, 'id' | 'name' | 'position' | 'usual_time' | 'archived_at'>

/** Filas para guardar todo de una vez. Las quitadas se archivan, y van primero para liberar su nombre. */
export function toRows(
  drafts: readonly MealDraft[],
  current: readonly Omit<MealRow, 'archived_at'>[],
  now: string = new Date().toISOString(),
): MealRow[] {
  const kept = new Set(drafts.map((draft) => draft.id))
  const removed = current
    .filter((meal) => !kept.has(meal.id))
    .map(({ id, name, position, usual_time }) => ({ id, name, position, usual_time, archived_at: now }))
  const active = drafts.map((draft, position) => ({
    id: draft.id,
    name: draft.name.trim(),
    position,
    usual_time: draft.time || null,
    archived_at: null,
  }))
  return [...removed, ...active]
}
