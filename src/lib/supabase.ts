import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { envResult } from '@/config/env'
import type { Database } from './database.types'

const TIMEOUT_MS = 15_000

/** Con mala cobertura una petición puede quedarse colgada: se corta y se avisa. */
const fetchWithTimeout: typeof fetch = async (input, init) => {
  const controller = new AbortController()
  const abort = () => controller.abort()
  init?.signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, TIMEOUT_MS)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
    init?.signal?.removeEventListener('abort', abort)
  }
}

let client: SupabaseClient<Database> | undefined

/** Se crea al usarlo, para poder enseñar antes la pantalla de configuración si falta algo. */
export function supabase(): SupabaseClient<Database> {
  if (!client) {
    if (!envResult.ok) throw new Error('Faltan variables de entorno')
    client = createClient<Database>(envResult.env.supabaseUrl, envResult.env.supabaseKey, {
      auth: { storageKey: 'auto-dieta-session', detectSessionInUrl: false },
      global: { fetch: fetchWithTimeout },
    })
  }
  return client
}

const PAGE = 1000

interface Page<T> {
  data: T[] | null
  error: unknown
}

/** Supabase devuelve como mucho 1000 filas por petición: esto las trae todas. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Page<T>>): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) return rows
  }
}
