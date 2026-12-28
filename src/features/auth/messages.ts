import { errorMessage } from '@/lib/errors'

type Action = 'signIn' | 'signUp' | 'code' | 'password'

const SIGN_UP_GENERIC = 'No se ha podido crear la cuenta con esos datos. Si ya tienes una, entra con ella.'

const MESSAGES: Record<string, string> = {
  signup_disabled: 'El registro está cerrado. Si necesitas una cuenta, pídesela a quien administra la app.',
  invalid_credentials: 'El email o la contraseña no son correctos.',
  email_not_confirmed: 'Falta confirmar esta cuenta. Pídeselo a quien administra la app.',
  user_already_exists: SIGN_UP_GENERIC,
  email_exists: SIGN_UP_GENERIC,
  email_address_invalid: 'Ese email no es válido. Revísalo.',
  weak_password: 'Esa contraseña es demasiado fácil. Prueba con una más larga.',
  same_password: 'La contraseña nueva tiene que ser distinta de la anterior.',
  otp_expired: 'El código no es correcto o ha caducado. Pide otro.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera unos minutos.',
  over_email_send_rate_limit: 'Se han enviado demasiados correos. Espera un rato antes de pedir otro.',
}

const FALLBACK: Record<Action, string> = {
  signIn: 'No se ha podido entrar. Vuelve a intentarlo.',
  signUp: SIGN_UP_GENERIC,
  code: 'No se ha podido comprobar el código. Vuelve a intentarlo.',
  password: 'No se ha podido cambiar la contraseña. Vuelve a intentarlo.',
}

export function authMessage(error: unknown, action: Action): string {
  const { code = '', name = '' } = (error ?? {}) as { code?: string; name?: string }
  const known = MESSAGES[code]
  if (known) return known
  if (name === 'AuthRetryableFetchError') return errorMessage(new Error('fetch'))
  return FALLBACK[action]
}
