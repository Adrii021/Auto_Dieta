import type { Food } from '@/features/foods'
import type { Recipe } from '@/features/recipes'
import { applyChange, entryFromFood, entryFromRecipe, rescaleEntry, repeatEntries, dayTotals } from './entries'

const food = {
  id: 'f1', name: 'Yogur', base_unit: 'g', kcal_100: 60, protein_100: 4, carbs_100: 5, fat_100: 3,
  sugars_100: null, saturated_100: null, fiber_100: null, salt_100: 0.1, archived_at: null,
} as Food
const recipe = { id: 'r1', name: 'Bol', servings: 2, archived_at: null, items: [{ food_id: 'f1', amount: 250 }] } as Recipe
const place = { entry_date: '2026-12-28', meal_id: 'm1' }

describe('entradas', () => {
  it('copia los valores calculados del alimento', () => {
    expect(entryFromFood(food, 125, place)).toMatchObject({
      ...place, food_id: 'f1', recipe_id: null, name: 'Yogur', amount: 125, unit: 'g',
      kcal: 75, protein_g: 5, carbs_g: 6.25, fat_g: 3.75, fiber_g: null,
    })
  })
  it('una ración de receta', () => {
    expect(entryFromRecipe(recipe, new Map([['f1', food]]), 1, place)).toMatchObject({
      food_id: null, recipe_id: 'r1', unit: 'racion', amount: 1, kcal: 75, protein_g: 5, carbs_g: 6.25, fat_g: 3.75,
    })
  })
  it('cambiar la cantidad tras editar el alimento respeta la copia', () => {
    const entry = entryFromFood(food, 100, place)
    const edited = new Map([['f1', { ...food, kcal_100: 90 }]])
    expect(rescaleEntry(entry, 200, edited, [])).toMatchObject({ id: entry.id, amount: 200, kcal: 120 })
  })
  it('repetir usa los valores de hoy, con ids nuevos, y copia lo que ya no está', () => {
    const known = entryFromFood(food, 100, place)
    const lost = { ...entryFromFood(food, 100, place), food_id: null }
    const day = { entry_date: '2026-12-29', meal_id: 'm1' }
    const [a, b] = repeatEntries([known, lost], new Map([['f1', { ...food, kcal_100: 90 }]]), [], day)
    expect(a).toMatchObject({ ...day, kcal: 90 })
    expect(b).toMatchObject({ ...day, kcal: 60 })
    expect(a?.id).not.toBe(known.id)
    // Mismo orden al leerlas del servidor
    expect(String(a?.created_at) < String(b?.created_at)).toBe(true)
  })
  it('totales del día', () => {
    expect(dayTotals([entryFromFood(food, 100, place), entryFromFood(food, 125, place)]).total.kcal).toBe(135)
  })
})

describe('applyChange', () => {
  const a = entryFromFood(food, 100, place)
  const b = entryFromFood(food, 200, place)
  it('añade, sustituye y quita', () => {
    expect(applyChange([a], { type: 'save', rows: [b] })).toEqual([a, b])
    expect(applyChange([a, b], { type: 'save', rows: [{ ...a, amount: 1 }] })[0]?.amount).toBe(1)
    expect(applyChange([a, b], { type: 'remove', rows: [a] })).toEqual([b])
  })
  it('deshacer devuelve la entrada a su sitio', () => {
    const first = { ...a, created_at: '2026-12-28T08:00:00.000Z' }
    const second = { ...b, created_at: '2026-12-28T09:00:00.000Z' }
    expect(applyChange([second], { type: 'save', rows: [first] })).toEqual([first, second])
  })
})
