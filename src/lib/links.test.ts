import { addLink, amountLink, newFoodLink, scanLink, todayLink } from './links'

it('construye los enlaces sin parámetros vacíos', () => {
  expect(todayLink({})).toBe('/')
  expect(todayLink({ day: '2026-12-27' })).toBe('/?dia=2026-12-27')
  expect(addLink({ meal: 'm' })).toBe('/?comida=m&panel=anadir')
  expect(amountLink({ food: 'f' }, { day: '2026-12-27', meal: 'm' })).toBe('/?dia=2026-12-27&comida=m&panel=cantidad&alimento=f')
  expect(amountLink({ recipe: 'r' }, {})).toBe('/?panel=cantidad&receta=r')
  expect(amountLink({ entry: 'e' }, {})).toBe('/?panel=cantidad&entrada=e')
  expect(scanLink({ meal: 'm' })).toBe('/escanear?comida=m')
  expect(newFoodLink({}, 'Pan & queso')).toBe('/alimentos/nuevo?usar=1&nombre=Pan+%26+queso')
})
