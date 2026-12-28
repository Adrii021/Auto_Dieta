const DAY_MINUTES = 24 * 60

/** La comida con la hora orientativa más cercana (dando la vuelta al reloj); si ninguna tiene hora, la primera. */
export function suggestMeal<T extends { usual_time: string | null }>(
  meals: readonly T[],
  now: Date = new Date(),
): T | null {
  const minutes = now.getHours() * 60 + now.getMinutes()
  let best = meals[0] ?? null
  let bestDistance = Infinity
  for (const meal of meals) {
    if (!meal.usual_time) continue
    const [hours = 0, mins = 0] = meal.usual_time.split(':').map(Number)
    const direct = Math.abs(hours * 60 + mins - minutes)
    const distance = Math.min(direct, DAY_MINUTES - direct)
    if (distance < bestDistance) {
      best = meal
      bestDistance = distance
    }
  }
  return best
}
