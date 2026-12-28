import { parseEnv } from './env'

const valid = { VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' }

describe('parseEnv', () => {
  it('acepta lo mínimo', () => {
    expect(parseEnv(valid)).toEqual({
      ok: true,
      env: { supabaseUrl: 'https://x.supabase.co', supabaseKey: 'sb_publishable_x', emailFlows: false },
    })
  })
  it('activa los correos solo con "true"', () => {
    const result = parseEnv({ ...valid, VITE_ENABLE_EMAIL_FLOWS: 'true' })
    expect(result.ok && result.env.emailFlows).toBe(true)
  })
  it('dice qué variable falta', () => {
    expect(parseEnv({ VITE_SUPABASE_URL: '' })).toEqual({
      ok: false,
      invalid: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'],
    })
  })
  it('rechaza una clave secreta', () => {
    expect(parseEnv({ ...valid, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' }).ok).toBe(false)
    const legacy = `x.${btoa(JSON.stringify({ role: 'service_role' }))}.x`
    expect(parseEnv({ ...valid, VITE_SUPABASE_PUBLISHABLE_KEY: legacy }).ok).toBe(false)
  })
})
