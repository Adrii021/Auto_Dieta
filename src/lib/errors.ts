export class OfflineError extends Error {
  constructor() {
    super('offline')
  }
}

const OFFLINE = 'Estás sin conexión. Para guardar hace falta internet; lo que has escrito sigue aquí.'
const NETWORK = 'No hay respuesta del servidor. Comprueba la conexión y vuelve a intentarlo.'
const GENERIC = 'Algo ha fallado y no se ha guardado. Vuelve a intentarlo.'

function field(error: unknown, key: 'code' | 'message' | 'name'): string {
  if (typeof error !== 'object' || error === null || !(key in error)) return ''
  return String((error as Record<string, unknown>)[key] ?? '')
}

/** Qué ha pasado y qué hacer. Nunca enseña el mensaje técnico. */
export function errorMessage(error: unknown): string {
  if (error instanceof OfflineError) return OFFLINE
  const code = field(error, 'code')
  const message = field(error, 'message')
  if (code === '23505' && message.includes('foods_user_barcode')) {
    return 'Ya tienes un alimento con ese código en tu biblioteca.'
  }
  if (code === '23505' && message.includes('meals_user_name')) {
    return 'Ya tienes otra comida con ese nombre. Cámbialo y guarda de nuevo.'
  }
  if (/fetch|network|load failed|abort|timed? ?out/i.test(`${message} ${field(error, 'name')}`)) return NETWORK
  if (code === 'PGRST301' || code === 'PGRST303' || code === '42501') {
    return 'Tu sesión ha caducado. Cierra sesión y vuelve a entrar.'
  }
  return GENERIC
}
