import { supabase } from '@/lib/supabase'

export interface Credentials {
  email: string
  password: string
}

export async function signIn(credentials: Credentials): Promise<void> {
  const { error } = await supabase().auth.signInWithPassword(credentials)
  if (error) throw error
}

/** Devuelve false si la cuenta queda pendiente de confirmar. */
export async function signUp(credentials: Credentials): Promise<boolean> {
  const { data, error } = await supabase().auth.signUp(credentials)
  if (error) throw error
  return data.session !== null
}

export async function verifyCode(email: string, token: string, type: 'email' | 'recovery'): Promise<void> {
  const { error } = await supabase().auth.verifyOtp({ email, token, type })
  if (error) throw error
}

export async function sendRecoveryCode(email: string): Promise<void> {
  const { error } = await supabase().auth.resetPasswordForEmail(email)
  if (error) throw error
}

export async function changePassword(password: string): Promise<void> {
  const { error } = await supabase().auth.updateUser({ password })
  if (error) throw error
}
