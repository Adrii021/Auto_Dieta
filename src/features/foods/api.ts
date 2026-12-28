import type { TablesInsert } from '@/lib/database.types'
import { fetchAll, supabase } from '@/lib/supabase'
import type { Food } from './model'

/** Todos, también los archivados: hay recetas que los siguen usando. */
export async function fetchFoods(): Promise<Food[]> {
  return fetchAll((from, to) => supabase().from('foods').select('*').order('id').range(from, to))
}

export type FoodInput = TablesInsert<'foods'> & { id: string }

/** El id lo pone la app: si la respuesta se pierde y se reintenta, no se duplica. */
export async function saveFood(food: FoodInput): Promise<Food> {
  const { data, error } = await supabase().from('foods').upsert(food).select().single()
  if (error) throw error
  return data
}

export type FoodFlags = Partial<Pick<Food, 'is_favorite' | 'archived_at'>>

export async function updateFlags(id: string, flags: FoodFlags): Promise<void> {
  const { error } = await supabase().from('foods').update(flags).eq('id', id)
  if (error) throw error
}
