import { emptyFoodForm, foodFormSchema } from './schemas'

const valid = { ...emptyFoodForm(), name: 'Yogur', kcal: '60', protein: '4', carbs: '5', fat: '3' }

describe('foodFormSchema', () => {
  it('solo pide nombre, kcal y macros; lo vacío es null, no 0', () => {
    const food = foodFormSchema.parse({ ...valid, fat: '3,25' })
    expect(food).toMatchObject({ name: 'Yogur', fat_100: 3.25, fiber_100: null, salt_100: null, brand: null, serving_amount: null })
  })
  it('un 0 escrito es 0', () => expect(foodFormSchema.parse({ ...valid, fiber: '0' }).fiber_100).toBe(0))
  it.each([
    [{ name: '  ' }, 'name'], [{ kcal: '' }, 'kcal'], [{ kcal: '1001' }, 'kcal'], [{ protein: '151' }, 'protein'],
    [{ fat: 'abc' }, 'fat'], [{ salt: 'x' }, 'salt'], [{ servingAmount: '0' }, 'servingAmount'],
  ])('rechaza %o', (change, field) => {
    const result = foodFormSchema.safeParse({ ...valid, ...change })
    expect(result.error?.issues[0]?.path).toEqual([field])
  })
  it('un nombre de ración sin cantidad no se guarda a medias', () => {
    const result = foodFormSchema.safeParse({ ...valid, servingLabel: '1 envase' })
    expect(result.error?.issues[0]?.path).toEqual(['servingAmount'])
  })
})
