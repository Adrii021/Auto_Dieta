import { targetFor } from './targets'

const history = [
  { effective_from: '2026-12-20', kcal: 2000 },
  { effective_from: '2026-12-28', kcal: 2200 },
]

describe('targetFor', () => {
  it('vale el último que ya había empezado', () => {
    expect(targetFor(history, '2026-12-27')?.kcal).toBe(2000)
    expect(targetFor(history, '2026-12-28')?.kcal).toBe(2200)
    expect(targetFor([...history].reverse(), '2027-01-05')?.kcal).toBe(2200)
  })
  it('antes del primero no hay objetivo', () => {
    expect(targetFor(history, '2026-12-19')).toBeNull()
  })
})
