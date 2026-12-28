import type { DayKey } from '@/domain/dates'

/** Dónde se va a apuntar. Sin día es hoy; sin comida, la que toque por la hora. */
export interface Destination {
  day?: DayKey | undefined
  meal?: string | undefined
}

function link(path: string, params: Record<string, string | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value)
  const text = search.toString()
  return text ? `${path}?${text}` : path
}

const place = ({ day, meal }: Destination) => ({ dia: day, comida: meal })

export const todayLink = (to: Pick<Destination, 'day'>) => link('/', { dia: to.day })
export const addLink = (to: Destination) => link('/', { ...place(to), panel: 'anadir' })
export const amountLink = (item: { food?: string; recipe?: string; entry?: string }, to: Destination) =>
  link('/', { ...place(to), panel: 'cantidad', alimento: item.food, receta: item.recipe, entrada: item.entry })
export const scanLink = (to: Destination) => link('/escanear', place(to))
/** Al guardar el alimento nuevo se pasa directamente a la cantidad. */
export const newFoodLink = (to: Destination, name = '') =>
  link('/alimentos/nuevo', { ...place(to), usar: '1', nombre: name })

export const readDestination = (search: URLSearchParams): Destination => ({
  day: search.get('dia') ?? undefined,
  meal: search.get('comida') ?? undefined,
})
