import { fetchAll, supabase } from '@/lib/supabase'
import type { Recipe, RecipeItem } from './model'
import type { RecipeFormOutput } from './schemas'

export async function fetchRecipes(): Promise<Recipe[]> {
  const [recipes, items] = await Promise.all([
    fetchAll((from, to) => supabase().from('recipes').select('*').order('id').range(from, to)),
    fetchAll<RecipeItem>((from, to) =>
      supabase().from('recipe_items').select('*').order('recipe_id').order('position').order('id').range(from, to),
    ),
  ])
  const byRecipe = new Map<string, RecipeItem[]>()
  for (const item of items) byRecipe.set(item.recipe_id, [...(byRecipe.get(item.recipe_id) ?? []), item])
  return recipes.map((recipe) => ({ ...recipe, items: byRecipe.get(recipe.id) ?? [] }))
}

/** Receta e ingredientes en una sola transacción. */
export async function saveRecipe(id: string | null, recipe: RecipeFormOutput): Promise<string> {
  const { data, error } = await supabase().rpc('save_recipe', {
    p_id: id,
    p_name: recipe.name,
    p_servings: recipe.servings,
    p_items: recipe.items,
  })
  if (error) throw error
  return data
}

export async function setArchived(id: string, archived_at: string | null): Promise<void> {
  const { error } = await supabase().from('recipes').update({ archived_at }).eq('id', id)
  if (error) throw error
}
