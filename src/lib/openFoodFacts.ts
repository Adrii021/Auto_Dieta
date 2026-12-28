import { z } from 'zod'
import { kjToKcal, OPTIONAL_KEYS, round2, type MainKey, type OptionalKey } from '@/domain/nutrition'

/**
 * Único sitio que conoce el formato de Open Food Facts. La versión va fija en la URL: sin ella puede llegar
 * el formato antiguo. El navegador no deja cambiar el User-Agent y su documentación no da alternativa.
 */
const ENDPOINT = 'https://world.openfoodfacts.org/api/v3.6/product'
const FIELDS = [
  'code', 'product_name', 'product_name_es', 'brands', 'product_quantity_unit',
  'serving_quantity', 'serving_quantity_unit', 'nutrition',
].join(',')
const TIMEOUT_MS = 8000

export interface ExternalProduct {
  name: string
  brand: string
  baseUnit: 'g' | 'ml'
  /** Por 100 g o 100 ml. null: el dato falta o es una estimación. */
  nutrients: Record<MainKey | OptionalKey, number | null>
  servingAmount: number | null
  /** true si están las kcal y los tres macros. */
  complete: boolean
}

export class ProductLookupError extends Error {}

const text = z.string().nullish().catch(null)
const nutrientSchema = z.object({ value: z.number(), unit: z.string(), source: text })
const productSchema = z.object({
  product_name: text,
  product_name_es: text,
  brands: text,
  product_quantity_unit: text,
  serving_quantity: z.coerce.number().positive().nullish().catch(null),
  serving_quantity_unit: text,
  nutrition: z
    .object({
      aggregated_set: z.object({
        per: z.string(),
        preparation: z.string(),
        nutrients: z.record(z.string(), z.unknown()),
      }),
    })
    .nullish()
    .catch(null),
})
const responseSchema = z.object({ product: productSchema })

const TO_GRAMS: Record<string, number> = { kg: 1000, g: 1, mg: 1e-3, µg: 1e-6, μg: 1e-6, mcg: 1e-6 }

const GRAM_KEYS: Record<Exclude<MainKey, 'kcal'> | OptionalKey, string> = {
  protein: 'proteins',
  carbs: 'carbohydrates',
  fat: 'fat',
  sugars: 'sugars',
  saturated: 'saturated-fat',
  fiber: 'fiber',
  salt: 'salt',
}

export function parseProduct(body: unknown): ExternalProduct | null {
  const parsed = responseSchema.safeParse(body)
  if (!parsed.success) return null
  const { product } = parsed.data

  const set = product.nutrition?.aggregated_set
  const usable = set && (set.per === '100g' || set.per === '100ml') && set.preparation === 'as_sold'
  const raw = usable ? set.nutrients : {}

  const read = (key: string) => {
    const nutrient = nutrientSchema.safeParse(raw[key])
    // Las estimaciones a partir de los ingredientes no están en la etiqueta: cuentan como desconocidas
    return nutrient.success && nutrient.data.source !== 'estimate' ? nutrient.data : null
  }
  const within = (value: number, max: number) => (value >= 0 && value <= max ? round2(value) : null)

  const grams = (key: string) => {
    const nutrient = read(key)
    const factor = nutrient && TO_GRAMS[nutrient.unit]
    return factor ? within(nutrient.value * factor, 150) : null
  }
  const kcal = () => {
    for (const key of ['energy-kcal', 'energy-kj']) {
      const nutrient = read(key)
      if (nutrient?.unit === 'kcal') return within(nutrient.value, 1000)
      if (nutrient?.unit.toLowerCase() === 'kj') return within(kjToKcal(nutrient.value), 1000)
    }
    return null
  }

  const nutrients: ExternalProduct['nutrients'] = {
    kcal: kcal(),
    protein: grams(GRAM_KEYS.protein),
    carbs: grams(GRAM_KEYS.carbs),
    fat: grams(GRAM_KEYS.fat),
    sugars: null,
    saturated: null,
    fiber: null,
    salt: null,
  }
  for (const key of OPTIONAL_KEYS) nutrients[key] = grams(GRAM_KEYS[key])

  // Las bebidas suelen llegar como "100g" aunque su etiqueta sea por 100 ml; lo delata la unidad del envase
  const isLiquid =
    set?.per === '100ml' || product.serving_quantity_unit === 'ml' || product.product_quantity_unit === 'ml'
  const baseUnit = isLiquid ? 'ml' : 'g'
  const servingMatches = (product.serving_quantity_unit ?? baseUnit) === baseUnit

  return {
    name: (product.product_name_es || product.product_name || '').trim().slice(0, 120),
    brand: (product.brands?.split(',')[0] ?? '').trim().slice(0, 80),
    baseUnit,
    nutrients,
    servingAmount: servingMatches && product.serving_quantity ? round2(product.serving_quantity) : null,
    complete: [nutrients.kcal, nutrients.protein, nutrients.carbs, nutrients.fat].every((value) => value !== null),
  }
}

/** Devuelve null si el producto no existe. Recuerda las respuestas: cada código se pide una vez por sesión. */
export function createProductLookup(fetcher: typeof fetch = (input, init) => fetch(input, init)) {
  const known = new Map<string, Promise<ExternalProduct | null>>()

  async function request(code: string): Promise<ExternalProduct | null> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const response = await fetcher(`${ENDPOINT}/${encodeURIComponent(code)}?fields=${FIELDS}`, {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'origin',
      })
      if (response.status === 404) return null
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return parseProduct(await response.json())
    } catch (cause) {
      throw new ProductLookupError('Open Food Facts no responde', { cause })
    } finally {
      clearTimeout(timer)
    }
  }

  return (code: string): Promise<ExternalProduct | null> => {
    const previous = known.get(code)
    if (previous) return previous
    const pending = request(code)
    known.set(code, pending)
    pending.catch(() => known.delete(code))
    return pending
  }
}

export const lookupProduct = createProductLookup()
