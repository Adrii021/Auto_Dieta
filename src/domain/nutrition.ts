export type MacroKey = 'protein' | 'carbs' | 'fat'
export type MainKey = 'kcal' | MacroKey
export type OptionalKey = 'sugars' | 'saturated' | 'fiber' | 'salt'

export type Macros = Record<MainKey, number>
/** Un nutriente desconocido es null, nunca 0. */
export type Nutrients = Macros & Record<OptionalKey, number | null>

export const MAIN_KEYS: readonly MainKey[] = ['kcal', 'protein', 'carbs', 'fat']
export const OPTIONAL_KEYS: readonly OptionalKey[] = ['sugars', 'saturated', 'fiber', 'salt']

const KJ_PER_KCAL = 4.184

/** Dos decimales, como la base de datos. El ajuste evita que 1.005 acabe en 1.00. */
export function round2(value: number): number {
  return Math.round((value + Math.sign(value) * 1e-9) * 100) / 100
}

function mapNutrients(n: Nutrients, fn: (value: number) => number): Nutrients {
  const opt = (value: number | null) => (value === null ? null : fn(value))
  return {
    kcal: fn(n.kcal),
    protein: fn(n.protein),
    carbs: fn(n.carbs),
    fat: fn(n.fat),
    sugars: opt(n.sugars),
    saturated: opt(n.saturated),
    fiber: opt(n.fiber),
    salt: opt(n.salt),
  }
}

/** De valores por 100 g o 100 ml a los de una cantidad. */
export function scale(per100: Nutrients, amount: number): Nutrients {
  return mapNutrients(per100, (value) => (value * amount) / 100)
}

export function perServing(total: Nutrients, servings: number): Nutrients {
  return mapNutrients(total, (value) => value / servings)
}

export function times(nutrients: Nutrients, factor: number): Nutrients {
  return mapNutrients(nutrients, (value) => value * factor)
}

export interface Sum {
  total: Nutrients
  /** Nutrientes a los que les falta el dato de algún sumando. */
  incomplete: OptionalKey[]
}

export function sum(items: readonly Nutrients[]): Sum {
  const total: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0, sugars: 0, saturated: 0, fiber: 0, salt: 0 }
  for (const item of items) for (const key of MAIN_KEYS) total[key] += item[key]

  const incomplete: OptionalKey[] = []
  for (const key of OPTIONAL_KEYS) {
    const known = items.map((item) => item[key]).filter((value) => value !== null)
    if (known.length < items.length) incomplete.push(key)
    total[key] = known.length === 0 && items.length > 0 ? null : known.reduce((a, b) => a + b, 0)
  }
  return { total, incomplete }
}

/** Lo que se guarda en el diario. Un total parcial se guarda como desconocido, para no darlo por bueno. */
export function toSnapshot(nutrients: Nutrients, incomplete: readonly OptionalKey[] = []): Nutrients {
  const rounded = mapNutrients(nutrients, round2)
  for (const key of incomplete) rounded[key] = null
  return rounded
}

export function remaining(target: number, consumed: number): number {
  return target - consumed
}

export function kjToKcal(kj: number): number {
  return kj / KJ_PER_KCAL
}

export function macroKcal({ protein, carbs, fat }: Pick<Macros, MacroKey>): number {
  return 4 * protein + 4 * carbs + 9 * fat
}

/** true si las kcal se alejan de los macros más de un 20 % y más de 20 kcal. Es un aviso, nunca bloquea. */
export function caloriesLookOff(macros: Macros): boolean {
  const difference = Math.abs(macroKcal(macros) - macros.kcal)
  return difference > 20 && difference > macros.kcal * 0.2
}

export function hasUnknown(nutrients: Nutrients): boolean {
  return OPTIONAL_KEYS.some((key) => nutrients[key] === null)
}

function sameNutrients(a: Nutrients, b: Nutrients): boolean {
  return [...MAIN_KEYS, ...OPTIONAL_KEYS].every((key) => a[key] === b[key])
}

/**
 * Cambia la cantidad de una entrada ya guardada. `current` son los valores que daría hoy su origen para la
 * cantidad anterior: si coinciden con la copia, se calcula desde ahí y no se arrastran redondeos. Si el
 * alimento se ha editado o ya no está, manda la copia.
 */
export function rescale(
  entry: { nutrients: Nutrients; amount: number },
  newAmount: number,
  current: Nutrients | null,
): Nutrients {
  const unchanged = current !== null && sameNutrients(toSnapshot(current), entry.nutrients)
  return toSnapshot(times(unchanged ? current : entry.nutrients, newAmount / entry.amount))
}
