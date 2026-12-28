import { defaultMeals, move, toRows, validateMeals, type MealDraft } from './mealsDraft'

const draft = (id: string, name: string): MealDraft => ({ id, name, time: '' })

describe('comidas', () => {
  it('propone cinco con su hora', () => {
    expect(defaultMeals().map(({ name, time }) => `${name} ${time}`)).toEqual([
      'Desayuno 08:00', 'Almuerzo 11:00', 'Comida 14:30', 'Merienda 18:00', 'Cena 21:00',
    ])
  })
  it('mueve sin salirse', () => {
    const list = [draft('a', 'A'), draft('b', 'B')]
    expect(move(list, 0, 1).map((m) => m.id)).toEqual(['b', 'a'])
    expect(move(list, 0, -1)).toEqual(list)
  })
  it('valida nombres vacíos, largos y repetidos', () => {
    expect(validateMeals([draft('a', 'Cena'), draft('b', ' cena ')])).toEqual({ b: 'Ya hay otra comida con ese nombre' })
    expect(validateMeals([draft('a', ' ')])).toEqual({ a: 'Ponle un nombre' })
    expect(validateMeals([draft('a', 'x'.repeat(31))])).toHaveProperty('a')
    expect(validateMeals([draft('a', 'Cena')])).toEqual({})
  })
  it('guarda el orden y archiva las quitadas, que van primero para liberar su nombre', () => {
    const now = '2026-12-28T10:00:00.000Z'
    const rows = toRows([{ id: 'b', name: ' Cena ', time: '21:00' }], [{ id: 'a', name: 'Cena', position: 0, usual_time: null }], now)
    expect(rows).toEqual([
      { id: 'a', name: 'Cena', position: 0, usual_time: null, archived_at: now },
      { id: 'b', name: 'Cena', position: 0, usual_time: '21:00', archived_at: null },
    ])
  })
})
