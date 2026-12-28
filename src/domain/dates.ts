/** Día local en formato YYYY-MM-DD. */
export type DayKey = string

const pad = (value: number) => String(value).padStart(2, '0')

/** Usa la hora local a propósito: toISOString() daría el día anterior de madrugada. */
export function toDayKey(date: Date = new Date()): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Mediodía local, para que los cambios de hora no muevan el día. */
function toDate(day: DayKey): Date {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  return new Date(year, month - 1, date, 12)
}

export function isDayKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && toDayKey(toDate(value)) === value
}

export function addDays(day: DayKey, amount: number): DayKey {
  const date = toDate(day)
  date.setDate(date.getDate() + amount)
  return toDayKey(date)
}

const shortDay = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })

export function dayLabel(day: DayKey, today: DayKey = toDayKey()): string {
  const parts = Object.fromEntries(shortDay.formatToParts(toDate(day)).map(({ type, value }) => [type, value]))
  const text = `${parts.weekday} ${parts.day} ${parts.month}`.replaceAll('.', '')
  if (day === today) return `Hoy, ${text}`
  if (day === addDays(today, -1)) return `Ayer, ${text}`
  if (day === addDays(today, 1)) return `Mañana, ${text}`
  const year = day.slice(0, 4)
  return text.charAt(0).toUpperCase() + text.slice(1) + (year === today.slice(0, 4) ? '' : ` ${year}`)
}
