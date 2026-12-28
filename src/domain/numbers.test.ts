import { formatGrams, formatKcal, parseAmount, parseDecimal, toInputValue } from './numbers'

describe('parseDecimal', () => {
  it.each([
    ['1,5', 1.5], ['1.5', 1.5], [' 125 ', 125], ['0,25', 0.25], ['0.125', 0.125], [',5', 0.5], ['1.560,5', 1560.5],
    // Con exactamente tres cifras detrás, el punto es de millares: así se escribe aquí y así lo muestra la app
    ['2.200', 2200],
  ])('%s', (text, value) => expect(parseDecimal(text)).toBe(value))
  it.each(['', '  ', 'abc', '1,2,3', '-4', '1e3', '.', '12a'])('rechaza "%s"', (text) =>
    expect(parseDecimal(text)).toBeNull(),
  )
})

describe('parseAmount', () => {
  it('redondea a lo que se guarda y rechaza lo que quedaría en 0', () => {
    expect(parseAmount('125,126')).toBe(125.13)
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('0,001')).toBeNull()
    expect(parseAmount('100000')).toBeNull()
    expect(parseAmount('')).toBeNull()
  })
})

describe('formato', () => {
  it('kcal sin decimales y con punto de millar', () => {
    expect(formatKcal(1560.4)).toBe('1.560')
    expect(formatKcal(-0.3)).toBe('0')
  })
  it('gramos', () => {
    expect(formatGrams(6.25)).toBe('6')
    expect(formatGrams(6.25, 'detail')).toBe('6,3')
  })
  it('desconocido es un guion, no cero', () => {
    expect(formatGrams(null, 'detail')).toBe('–')
    expect(formatGrams(0, 'detail')).toBe('0')
  })
  it('valor para un campo: coma y sin millares', () => {
    expect(toInputValue(1560.5)).toBe('1560,5')
    expect(toInputValue(null)).toBe('')
  })
  it('lo que se pone en un campo se vuelve a leer igual', () => {
    for (const n of [0.13, 1.5, 125, 2200, 1560.25]) expect(parseDecimal(toInputValue(n))).toBe(n)
  })
})
