import type { DayKey } from '@/domain/dates'
import { fetchAll, supabase } from '@/lib/supabase'
import type { DiaryChange, Entry } from './entries'

const COLUMNS =
  'id, created_at, entry_date, meal_id, food_id, recipe_id, name, amount, unit, kcal, protein_g, carbs_g, fat_g, sugars_g, saturated_g, fiber_g, salt_g'

export async function fetchDay(day: DayKey): Promise<Entry[]> {
  return fetchAll<Entry>((from, to) =>
    supabase()
      .from('diary_entries')
      .select(COLUMNS)
      .eq('entry_date', day)
      .order('created_at')
      .order('id')
      .range(from, to)
      .overrideTypes<Entry[], { merge: false }>(),
  )
}

/** Guardar usa el id que puso la app: repetir la petición no duplica la entrada. */
export async function applyRemotely({ type, rows }: DiaryChange): Promise<void> {
  const table = supabase().from('diary_entries')
  const { error } =
    type === 'save' ? await table.upsert([...rows]) : await table.delete().in('id', rows.map(({ id }) => id))
  if (error) throw error
}
