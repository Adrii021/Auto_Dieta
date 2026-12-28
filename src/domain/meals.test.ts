import { suggestMeal } from './meals'

const meal = (id: string, usual_time: string | null) => ({ id, usual_time })
const at = (h: number, m = 0) => new Date(2026, 11, 28, h, m)
const meals = [meal('desayuno', '08:00:00'), meal('comida', '14:30:00'), meal('cena', '21:00:00')]

describe('suggestMeal', () => {
  it('elige la hora más cercana', () => {
    expect(suggestMeal(meals, at(9))?.id).toBe('desayuno')
    expect(suggestMeal(meals, at(13))?.id).toBe('comida')
  })
  it('pasada la medianoche sigue siendo la cena', () => {
    expect(suggestMeal(meals, at(0, 30))?.id).toBe('cena')
  })
  it('sin horas, la primera', () => {
    expect(suggestMeal([meal('x', null), meal('y', null)], at(9))?.id).toBe('x')
  })
  it('sin comidas, nada', () => expect(suggestMeal([], at(9))).toBeNull())
})
