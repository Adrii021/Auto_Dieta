import { errorMessage, OfflineError } from './errors'

describe('errorMessage', () => {
  it('traduce lo conocido', () => {
    expect(errorMessage(new OfflineError())).toMatch(/sin conexión/i)
    expect(errorMessage({ code: '23505', message: 'x "foods_user_barcode"' })).toMatch(/código/)
    expect(errorMessage({ code: '23505', message: 'x "meals_user_name"' })).toMatch(/comida/)
    expect(errorMessage({ code: '', message: 'TypeError: Failed to fetch' })).toMatch(/conexión/)
  })
  it('no enseña mensajes técnicos', () => {
    expect(errorMessage(new Error('relation "x" does not exist'))).not.toMatch(/relation/)
  })
})
