/**
 * Mismo formato que `npx supabase gen types typescript`. Mientras no haya proyecto de Supabase se mantiene a
 * mano; tests/db/types.test.ts comprueba que coincide con las migraciones.
 */
type Table<Row, Generated extends keyof Row> = {
  Row: Row
  Insert: Omit<Row, Generated> & Partial<Pick<Row, Generated>>
  Update: Partial<Row>
  Relationships: []
}

type Stamps = { created_at: string; updated_at: string }

export type BaseUnit = 'g' | 'ml'
export type FoodSource = 'manual' | 'open_food_facts'

type NutritionTargets = Stamps & {
  user_id: string
  effective_from: string
  kcal: number
  protein_g: number
  carbs_g: number
  fat_g: number
}

type Meals = Stamps & {
  id: string
  user_id: string
  name: string
  position: number
  usual_time: string | null
  archived_at: string | null
}

type Foods = Stamps & {
  id: string
  user_id: string
  barcode: string | null
  name: string
  brand: string | null
  base_unit: BaseUnit
  kcal_100: number
  protein_100: number
  carbs_100: number
  fat_100: number
  sugars_100: number | null
  saturated_100: number | null
  fiber_100: number | null
  salt_100: number | null
  serving_label: string | null
  serving_amount: number | null
  source: FoodSource
  is_favorite: boolean
  last_amount: number | null
  last_used_at: string | null
  use_count: number
  archived_at: string | null
}

type Recipes = Stamps & {
  id: string
  user_id: string
  name: string
  servings: number
  archived_at: string | null
}

type RecipeItems = {
  id: string
  user_id: string
  recipe_id: string
  food_id: string
  amount: number
  position: number
}

type DiaryEntries = Stamps & {
  id: string
  user_id: string
  entry_date: string
  meal_id: string
  food_id: string | null
  recipe_id: string | null
  name: string
  amount: number
  unit: string
  kcal: number
  protein_g: number
  carbs_g: number
  fat_g: number
  sugars_g: number | null
  saturated_g: number | null
  fiber_g: number | null
  salt_g: number | null
}

export type Database = {
  public: {
    Tables: {
      nutrition_targets: Table<NutritionTargets, 'user_id' | keyof Stamps>
      meals: Table<Meals, 'id' | 'user_id' | 'position' | 'usual_time' | 'archived_at' | keyof Stamps>
      foods: Table<
        Foods,
        | 'id' | 'user_id' | 'barcode' | 'brand' | 'base_unit' | 'sugars_100' | 'saturated_100' | 'fiber_100'
        | 'salt_100' | 'serving_label' | 'serving_amount' | 'source' | 'is_favorite' | 'last_amount'
        | 'last_used_at' | 'use_count' | 'archived_at' | keyof Stamps
      >
      recipes: Table<Recipes, 'id' | 'user_id' | 'servings' | 'archived_at' | keyof Stamps>
      recipe_items: Table<RecipeItems, 'id' | 'user_id' | 'position'>
      diary_entries: Table<
        DiaryEntries,
        | 'id' | 'user_id' | 'food_id' | 'recipe_id' | 'sugars_g' | 'saturated_g' | 'fiber_g' | 'salt_g' | keyof Stamps
      >
    }
    Views: Record<never, never>
    Functions: {
      save_recipe: {
        Args: { p_id: string | null; p_name: string; p_servings: number; p_items: { food_id: string; amount: number }[] }
        Returns: string
      }
      delete_my_account: { Args: Record<never, never>; Returns: undefined }
    }
    Enums: { base_unit: BaseUnit; food_source: FoodSource }
    CompositeTypes: Record<never, never>
  }
}

export type TableName = keyof Database['public']['Tables']
export type Tables<T extends TableName> = Database['public']['Tables'][T]['Row']
export type TablesInsert<T extends TableName> = Database['public']['Tables'][T]['Insert']
