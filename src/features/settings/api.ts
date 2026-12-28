import type { Tables, TableName } from '@/lib/database.types'
import { fetchAll, supabase } from '@/lib/supabase'
import type { Meal, MealRow } from './mealsDraft'

export type Target = Tables<'nutrition_targets'>
export type TargetInput = Pick<Target, 'effective_from' | 'kcal' | 'protein_g' | 'carbs_g' | 'fat_g'>

export async function fetchTargets(): Promise<Target[]> {
  return fetchAll((from, to) =>
    supabase().from('nutrition_targets').select('*').order('effective_from').range(from, to),
  )
}

export async function saveTarget(target: TargetInput): Promise<void> {
  const { error } = await supabase()
    .from('nutrition_targets')
    .upsert(target, { onConflict: 'user_id,effective_from' })
  if (error) throw error
}

/** Todas, también las archivadas: los días pasados las siguen necesitando. */
export async function fetchMeals(): Promise<Meal[]> {
  return fetchAll((from, to) => supabase().from('meals').select('*').order('position').order('id').range(from, to))
}

export async function saveMeals(rows: MealRow[]): Promise<void> {
  const { error } = await supabase().from('meals').upsert(rows)
  if (error) throw error
}

export async function deleteAccount(): Promise<void> {
  const { error } = await supabase().rpc('delete_my_account')
  if (error) throw error
}

const EXPORT_ORDER: Record<TableName, string[]> = {
  nutrition_targets: ['effective_from'],
  meals: ['id'],
  foods: ['id'],
  recipes: ['id'],
  recipe_items: ['id'],
  diary_entries: ['entry_date', 'id'],
}

export async function fetchEverything(): Promise<Record<string, unknown[]>> {
  const tables = Object.entries(EXPORT_ORDER) as [TableName, string[]][]
  const results = await Promise.all(
    tables.map(async ([table, columns]) => {
      const rows = await fetchAll<Record<string, unknown>>((from, to) => {
        const query = supabase().from(table).select('*')
        for (const column of columns) void query.order(column)
        return query.range(from, to)
      })
      return [table, rows] as const
    }),
  )
  return Object.fromEntries(results)
}
