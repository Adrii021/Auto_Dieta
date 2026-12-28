const integer = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' })
const oneDecimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, useGrouping: 'always' })
const upToTwo = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' })

export const UNKNOWN = '–'

/** Intl devuelve "-0" para valores como -0.3. */
const clean = (text: string) => (text === '-0' ? '0' : text)

export function formatKcal(value: number): string {
  return clean(integer.format(value))
}

export function formatGrams(value: number | null, precision: 'summary' | 'detail' = 'summary'): string {
  if (value === null) return UNKNOWN
  return clean((precision === 'detail' ? oneDecimal : integer).format(value))
}

export function formatAmount(value: number): string {
  return upToTwo.format(value)
}

/** Lo que cabe en numeric(8,2), con margen para multiplicar. */
export const MAX_AMOUNT = 99_999

/** Cantidad de comida: mayor que 0 al redondear a los dos decimales que se guardan. null si no vale. */
export function parseAmount(text: string): number | null {
  const value = parseDecimal(text)
  if (value === null || value > MAX_AMOUNT) return null
  return Math.round(value * 100) / 100 || null
}

/** Texto para un campo editable: coma decimal y sin puntos de millar. */
export function toInputValue(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value).replace('.', ',')
}

/**
 * Lee un número escrito con coma o con punto. Devuelve null si no es un número positivo o cero.
 * Un punto seguido de exactamente tres cifras ("2.200") es de millares, salvo tras un cero ("0.125").
 */
export function parseDecimal(text: string): number | null {
  const compact = text.trim()
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(compact)) {
    return Number(compact.replaceAll('.', '').replace(',', '.'))
  }
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(compact)) return null
  return Number(compact.replace(',', '.'))
}
