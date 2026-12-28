import { z } from 'zod'

export const MIN_PASSWORD = 10

const email = z.string().trim().pipe(z.email('Escribe un email válido'))
const newPassword = z.string().min(MIN_PASSWORD, `Al menos ${MIN_PASSWORD} caracteres`)

export const signInSchema = z.object({ email, password: z.string().min(1, 'Escribe tu contraseña') })
export const signUpSchema = z.object({ email, password: newPassword })
export const emailSchema = z.object({ email })
export const codeSchema = z.object({ code: z.string().trim().regex(/^\d{6,10}$/, 'Son solo números, sin espacios') })
export const passwordSchema = z.object({ password: newPassword })
