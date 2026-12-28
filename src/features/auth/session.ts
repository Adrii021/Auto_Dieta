import type { User } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { clearUserCache } from '@/lib/queryClient'
import { supabase } from '@/lib/supabase'

export interface CurrentUser {
  id: string
  email: string
}
export type AuthState = { status: 'loading' } | { status: 'out' } | { status: 'in'; user: CurrentUser }

/** Recuerda quién ha entrado para poder abrir sin conexión aunque el token haya caducado. */
const IDENTITY_KEY = 'auto-dieta-user'

function readIdentity(): CurrentUser | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(IDENTITY_KEY) ?? 'null')
    if (typeof value === 'object' && value && 'id' in value && 'email' in value) {
      return { id: String(value.id), email: String(value.email) }
    }
  } catch {
    // Sin almacenamiento o con datos rotos: se pide entrar
  }
  return null
}

const remembered = readIdentity()
let state: AuthState = remembered ? { status: 'in', user: remembered } : { status: 'loading' }
const listeners = new Set<() => void>()

function update(next: AuthState) {
  const previous = state
  state = next
  if (previous.status === 'in' && (next.status !== 'in' || next.user.id !== previous.user.id)) {
    void clearUserCache(previous.user.id)
  }
  if (next.status === 'in') localStorage.setItem(IDENTITY_KEY, JSON.stringify(next.user))
  else localStorage.removeItem(IDENTITY_KEY)
  listeners.forEach((notify) => notify())
}

function signedIn({ id, email = '' }: User) {
  if (state.status !== 'in' || state.user.id !== id || state.user.email !== email) {
    update({ status: 'in', user: { id, email } })
  }
}

export function startAuth(): void {
  const { auth } = supabase()
  auth.onAuthStateChange((event, session) => {
    if (session) signedIn(session.user)
    else if (event === 'SIGNED_OUT') update({ status: 'out' })
  })
  void auth.getSession().then(({ data, error }) => {
    if (data.session) signedIn(data.session.user)
    // Con error de red no se sabe: si había alguien, sigue dentro con sus datos guardados
    else if (!error || state.status === 'loading') update({ status: 'out' })
  })
}

export function useAuth(): AuthState {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => state,
  )
}

/** Cierra la sesión de este dispositivo y borra sus datos locales, haya red o no. */
export async function signOut(): Promise<void> {
  await supabase().auth.signOut({ scope: 'local' })
  if (state.status === 'in') update({ status: 'out' })
}
