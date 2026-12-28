import { authMessage } from './messages'

describe('authMessage', () => {
  it('no revela si un email ya está registrado', () => {
    expect(authMessage({ code: 'user_already_exists' }, 'signUp')).toBe(authMessage({ code: 'email_exists' }, 'signUp'))
    expect(authMessage({ code: 'user_already_exists' }, 'signUp')).not.toMatch(/ya (existe|está registrad)/i)
    expect(authMessage({ code: 'invalid_credentials' }, 'signIn')).toMatch(/email o la contraseña/i)
  })
  it('dice que el registro está cerrado', () => {
    expect(authMessage({ code: 'signup_disabled' }, 'signUp')).toMatch(/^El registro está cerrado/)
  })
  it('distingue los fallos de red', () => {
    expect(authMessage({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' }, 'signIn')).toMatch(/conexión/)
  })
})
