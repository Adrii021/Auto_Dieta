import type { Nutrients } from '@/domain/nutrition'
import { matches } from '@/domain/text'
import type { Tables } from '@/lib/database.types'

export type Food = Tables<'foods'>

export const foodNutrients = (food: Food): Nutrients => ({
  kcal: food.kcal_100,
  protein: food.protein_100,
  carbs: food.carbs_100,
  fat: food.fat_100,
  sugars: food.sugars_100,
  saturated: food.saturated_100,
  fiber: food.fiber_100,
  salt: food.salt_100,
})

export const foodsById = (foods: readonly Food[]): Map<string, Food> => new Map(foods.map((food) => [food.id, food]))

export const activeFoods = (foods: readonly Food[]): Food[] => foods.filter((food) => !food.archived_at)

export const findByBarcode = (foods: readonly Food[], code: string): Food | null =>
  foods.find((food) => food.barcode === code && !food.archived_at) ?? null

export const searchFoods = (foods: readonly Food[], query: string): Food[] =>
  foods.filter((food) => matches(`${food.name} ${food.brand ?? ''}`, query))

/** Lo último usado o, si aún no se ha usado, lo último creado. */
export const byRecent = (foods: readonly Food[]): Food[] => {
  const moment = (food: Food) => Date.parse(food.last_used_at ?? food.created_at)
  return [...foods].sort((a, b) => moment(b) - moment(a))
}

export const byName = <T extends { name: string }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => a.name.localeCompare(b.name, 'es'))
