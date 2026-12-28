import { matches } from './text'

describe('matches', () => {
  it('ignora acentos, mayúsculas y orden', () => {
    expect(matches('Plátano de Canarias', 'platano')).toBe(true)
    expect(matches('Yogur natural Hacendado', 'hacen yog')).toBe(true)
    expect(matches('Yogur natural', 'avena')).toBe(false)
    expect(matches('Yogur', '  ')).toBe(true)
  })
})
