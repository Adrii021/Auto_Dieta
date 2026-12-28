import type { DayKey } from '@/domain/dates'
import { rescale, scale, sum, times, toSnapshot, type Nutrients, type OptionalKey, type Sum } from '@/domain/nutrition'
import { foodNutrients, type Food } from '@/features/foods'
import { recipeServing, type Recipe } from '@/features/recipes'
import type { Tables } from '@/lib/database.types'

/** Una entrada con su copia de los valores. Los ids y la hora los pone la app para poder pintarla ya. */
export type Entry = Omit<Tables<'diary_entries'>, 'user_id' | 'updated_at'>
export interface Place {
  entry_date: DayKey
  meal_id: string
}
type FoodMap = ReadonlyMap<string, Food>

export const entryNutrients = (entry: Entry): Nutrients => ({
  kcal: entry.kcal,
  protein: entry.protein_g,
  carbs: entry.carbs_g,
  fat: entry.fat_g,
  sugars: entry.sugars_g,
  saturated: entry.saturated_g,
  fiber: entry.fiber_g,
  salt: entry.salt_g,
})

const nutrientColumns = (nutrients: Nutrients) => ({
  kcal: nutrients.kcal,
  protein_g: nutrients.protein,
  carbs_g: nutrients.carbs,
  fat_g: nutrients.fat,
  sugars_g: nutrients.sugars,
  saturated_g: nutrients.saturated,
  fiber_g: nutrients.fiber,
  salt_g: nutrients.salt,
})

const identity = () => ({ id: crypto.randomUUID() as string, created_at: new Date().toISOString() })

export function entryFromFood(food: Food, amount: number, place: Place): Entry {
  return {
    ...identity(),
    ...place,
    food_id: food.id,
    recipe_id: null,
    name: food.name,
    amount,
    unit: food.base_unit,
    ...nutrientColumns(toSnapshot(scale(foodNutrients(food), amount))),
  }
}

export function entryFromRecipe(recipe: Recipe, foods: FoodMap, servings: number, place: Place): Entry {
  const { serving, incomplete } = recipeServing(recipe, foods)
  return {
    ...identity(),
    ...place,
    food_id: null,
    recipe_id: recipe.id,
    name: recipe.name,
    amount: servings,
    unit: 'racion',
    ...nutrientColumns(toSnapshot(times(serving, servings), incomplete)),
  }
}

/** Valores que daría hoy el origen de la entrada para una cantidad, o null si ya no está. */
function currentNutrients(entry: Entry, amount: number, foods: FoodMap, recipes: readonly Recipe[]): Nutrients | null {
  const food = entry.food_id ? foods.get(entry.food_id) : undefined
  if (food && food.base_unit === entry.unit) return scale(foodNutrients(food), amount)
  const recipe = entry.recipe_id ? recipes.find(({ id }) => id === entry.recipe_id) : undefined
  if (!recipe) return null
  const { serving, incomplete } = recipeServing(recipe, foods)
  const result = times(serving, amount)
  for (const key of incomplete as OptionalKey[]) result[key] = null
  return result
}

export function rescaleEntry(entry: Entry, amount: number, foods: FoodMap, recipes: readonly Recipe[]): Entry {
  const nutrients = rescale(
    { nutrients: entryNutrients(entry), amount: entry.amount },
    amount,
    currentNutrients(entry, entry.amount, foods, recipes),
  )
  return { ...entry, amount, ...nutrientColumns(nutrients) }
}

/** Repite entradas en otro día con los valores actuales; si el origen ya no está, copia los de entonces. */
export function repeatEntries(
  entries: readonly Entry[],
  foods: FoodMap,
  recipes: readonly Recipe[],
  place: Place,
): Entry[] {
  const start = Date.now()
  return entries.map((entry, index) => {
    const nutrients = currentNutrients(entry, entry.amount, foods, recipes)
    return {
      ...entry,
      ...identity(),
      created_at: new Date(start + index).toISOString(),
      ...place,
      ...(nutrients && nutrientColumns(toSnapshot(nutrients))),
    }
  })
}

export const dayTotals = (entries: readonly Entry[]): Sum => sum(entries.map(entryNutrients))

export interface DiaryChange {
  type: 'save' | 'remove'
  rows: readonly Entry[]
}

/** Aplica un cambio a la lista del día, en orden de creación. */
export function applyChange(entries: readonly Entry[], { type, rows }: DiaryChange): Entry[] {
  const changed = new Map(rows.map((row) => [row.id, row]))
  if (type === 'remove') return entries.filter((entry) => !changed.has(entry.id))
  const updated = entries.map((entry) => changed.get(entry.id) ?? entry)
  const known = new Set(entries.map((entry) => entry.id))
  const added = rows.filter((row) => !known.has(row.id))
  return [...updated, ...added].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
}

export const unitLabel = (unit: string, amount?: number) =>
  unit === 'racion' ? (amount === 1 ? 'ración' : 'raciones') : unit
