import { z } from 'zod'
import { amountSchema, requiredNumber } from '@/domain/form'

export const recipeSchema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(120, 'Como mucho 120 letras'),
  servings: requiredNumber(0.01, 999, 'Entre 0,01 y 999 raciones'),
  items: z.array(z.object({ food_id: z.string(), amount: amountSchema })).min(1, 'Añade al menos un ingrediente'),
})
export type RecipeFormInput = z.input<typeof recipeSchema>
export type RecipeFormOutput = z.output<typeof recipeSchema>
