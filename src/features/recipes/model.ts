import { perServing, scale, sum, type Nutrients, type Sum } from '@/domain/nutrition'
import { foodNutrients, type Food } from '@/features/foods'
import type { Tables } from '@/lib/database.types'

export type RecipeItem = Tables<'recipe_items'>
export type Recipe = Tables<'recipes'> & { items: RecipeItem[] }

export function recipeSum(
  items: readonly { food_id: string; amount: number }[],
  foods: ReadonlyMap<string, Food>,
): Sum {
  return sum(
    items.flatMap(({ food_id, amount }) => {
      const food = foods.get(food_id)
      return food ? [scale(foodNutrients(food), amount)] : []
    }),
  )
}

export interface Serving extends Sum {
  serving: Nutrients
}

export function recipeServing(recipe: Pick<Recipe, 'items' | 'servings'>, foods: ReadonlyMap<string, Food>): Serving {
  const result = recipeSum(recipe.items, foods)
  return { ...result, serving: perServing(result.total, recipe.servings) }
}

export const activeRecipes = (recipes: readonly Recipe[]): Recipe[] => recipes.filter((recipe) => !recipe.archived_at)
