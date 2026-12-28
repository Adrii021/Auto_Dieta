import { recipeSchema } from './schemas'

const valid = { name: 'Bol', servings: '2', items: [{ food_id: 'f', amount: '250' }] }

describe('recipeSchema', () => {
  it('lee cantidades con coma', () => {
    expect(recipeSchema.parse({ ...valid, servings: '1,5' })).toEqual({ name: 'Bol', servings: 1.5, items: [{ food_id: 'f', amount: 250 }] })
  })
  it('pide al menos un ingrediente y cantidades mayores que 0', () => {
    expect(recipeSchema.safeParse({ ...valid, items: [] }).success).toBe(false)
    expect(recipeSchema.safeParse({ ...valid, servings: '0' }).success).toBe(false)
    expect(recipeSchema.safeParse({ ...valid, items: [{ food_id: 'f', amount: '' }] }).success).toBe(false)
  })
})
