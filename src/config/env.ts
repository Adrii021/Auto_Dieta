import * as z from 'zod/mini'

function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true
  try {
    return atob(key.split('.')[1] ?? '').includes('service_role')
  } catch {
    return false
  }
}

const schema = z.object({
  VITE_SUPABASE_URL: z.url(),
  // Una clave secreta en el cliente daría acceso a los datos de todos
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().check(z.minLength(1), z.refine((key) => !isSecretKey(key))),
  VITE_ENABLE_EMAIL_FLOWS: z.optional(z.string()),
})

export interface Env {
  supabaseUrl: string
  supabaseKey: string
  /** Confirmación y recuperación de contraseña por código. Necesita un SMTP propio. */
  emailFlows: boolean
}

export type EnvResult = { ok: true; env: Env } | { ok: false; invalid: string[] }

export function parseEnv(raw: Record<string, unknown>): EnvResult {
  const result = schema.safeParse(raw)
  if (!result.success) {
    return { ok: false, invalid: [...new Set(result.error.issues.map((issue) => String(issue.path[0])))] }
  }
  return {
    ok: true,
    env: {
      supabaseUrl: result.data.VITE_SUPABASE_URL,
      supabaseKey: result.data.VITE_SUPABASE_PUBLISHABLE_KEY,
      emailFlows: result.data.VITE_ENABLE_EMAIL_FLOWS === 'true',
    },
  }
}

export const envResult = parseEnv(import.meta.env)
export const emailFlowsEnabled = envResult.ok && envResult.env.emailFlows
