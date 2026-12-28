import {
  caloriesLookOff,
  hasUnknown,
  kjToKcal,
  perServing,
  remaining,
  rescale,
  scale,
  sum,
  toSnapshot,
  type Nutrients,
} from './nutrition'

const yogurt: Nutrients = {
  kcal: 60, protein: 4, carbs: 5, fat: 3, sugars: 5, saturated: 2, fiber: null, salt: 0.1,
}
const main = ({ kcal, protein, carbs, fat }: Nutrients) => ({ kcal, protein, carbs, fat })

describe('scale', () => {
  it('calcula 125 g de yogur', () => {
    expect(main(toSnapshot(scale(yogurt, 125)))).toEqual({ kcal: 75, protein: 5, carbs: 6.25, fat: 3.75 })
  })
  it('mantiene null lo desconocido', () => {
    expect(scale(yogurt, 125).fiber).toBeNull()
  })
})

describe('recetas', () => {
  it('250 g de yogur en 2 raciones: una ración', () => {
    const total = sum([scale(yogurt, 250)]).total
    expect(main(toSnapshot(perServing(total, 2)))).toEqual({ kcal: 75, protein: 5, carbs: 6.25, fat: 3.75 })
  })
})

describe('sum', () => {
  it('suma lo conocido y marca lo incompleto', () => {
    const { total, incomplete } = sum([yogurt, { ...yogurt, fiber: 2 }])
    expect(total.fiber).toBe(2)
    expect(incomplete).toEqual(['fiber'])
  })
  it('es null si no se conoce en ningún sumando', () => {
    expect(sum([yogurt, yogurt]).total.fiber).toBeNull()
  })
  it('una lista vacía suma cero y está completa', () => {
    const { total, incomplete } = sum([])
    expect(total.kcal).toBe(0)
    expect(total.fiber).toBe(0)
    expect(incomplete).toEqual([])
  })
  it('suma los valores guardados, no los redondeados al mostrar', () => {
    const e = { ...yogurt, kcal: 0.4 }
    expect(sum([e, e, e]).total.kcal).toBeCloseTo(1.2)
  })
})

describe('toSnapshot', () => {
  it('guarda como desconocido un total parcial', () => {
    const { total, incomplete } = sum([yogurt, { ...yogurt, fiber: 2 }])
    expect(toSnapshot(total, incomplete).fiber).toBeNull()
  })
  it('redondea bien los medios céntimos', () => {
    expect(toSnapshot({ ...yogurt, kcal: 1.005 }).kcal).toBe(1.01)
  })
})

describe('remaining', () => {
  it('puede ser negativo', () => expect(remaining(2200, 2320)).toBe(-120))
})

describe('kjToKcal', () => {
  it('convierte 418,4 kJ', () => expect(kjToKcal(418.4)).toBeCloseTo(100))
})

describe('caloriesLookOff', () => {
  it('acepta diferencias pequeñas', () => {
    expect(caloriesLookOff({ kcal: 60, protein: 4, carbs: 5, fat: 3 })).toBe(false)
    expect(caloriesLookOff({ kcal: 10, protein: 0, carbs: 6, fat: 0 })).toBe(false)
  })
  it('avisa si se aleja más de un 20 % y de 20 kcal', () => {
    expect(caloriesLookOff({ kcal: 250, protein: 10, carbs: 10, fat: 1 })).toBe(true)
    expect(caloriesLookOff({ kcal: 0, protein: 10, carbs: 10, fat: 1 })).toBe(true)
  })
})

describe('rescale', () => {
  const snapshot = toSnapshot(scale(yogurt, 1))
  it('usa el origen si no ha cambiado, sin arrastrar redondeos', () => {
    expect(rescale({ nutrients: snapshot, amount: 1 }, 200, scale(yogurt, 1)).fat).toBe(6)
    const precise = { ...yogurt, protein: 0.4 }
    const tiny = toSnapshot(scale(precise, 1))
    expect(tiny.protein).toBe(0)
    expect(rescale({ nutrients: tiny, amount: 1 }, 200, scale(precise, 1)).protein).toBe(0.8)
  })
  it('respeta la copia guardada si el alimento se ha editado después', () => {
    const edited = { ...yogurt, kcal: 90 }
    const saved = toSnapshot(scale(yogurt, 100))
    expect(rescale({ nutrients: saved, amount: 100 }, 200, scale(edited, 100)).kcal).toBe(120)
  })
  it('escala la copia si el origen ya no está', () => {
    const saved = toSnapshot(scale(yogurt, 100))
    expect(rescale({ nutrients: saved, amount: 100 }, 50, null).kcal).toBe(30)
  })
})

describe('hasUnknown', () => {
  it('detecta huecos', () => {
    expect(hasUnknown(yogurt)).toBe(true)
    expect(hasUnknown({ ...yogurt, fiber: 0 })).toBe(false)
  })
})
