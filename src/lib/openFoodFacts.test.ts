import nutella from '../../tests/fixtures/off-nutella-3017620422003.json'
import { createProductLookup, parseProduct, ProductLookupError } from './openFoodFacts'

type Override = { set?: Record<string, unknown>; nutrients?: Record<string, unknown>; product?: Record<string, unknown> }
function response({ set, nutrients, product }: Override = {}) {
  const base = nutella.product.nutrition.aggregated_set
  return {
    ...nutella,
    product: {
      ...nutella.product,
      ...product,
      nutrition: { aggregated_set: { ...base, ...set, nutrients: { ...base.nutrients, ...nutrients } } },
    },
  }
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('parseProduct', () => {
  it('lee la respuesta real de Nutella', () => {
    expect(parseProduct(nutella)).toEqual({
      name: 'Nutella',
      brand: 'Ferrero',
      baseUnit: 'g',
      nutrients: {
        kcal: 539, protein: 6.3, carbs: 57.5, fat: 30.9, saturated: 10.6, fiber: 0, salt: 0.11,
        sugars: nutella.product.nutrition.aggregated_set.nutrients.sugars.value,
      },
      servingAmount: null,
      complete: true,
    })
  })
  it('pasa kJ a kcal si faltan las kcal', () => {
    const product = parseProduct(response({ nutrients: { 'energy-kcal': undefined, 'energy-kj': { value: 418.4, unit: 'kJ' } } }))
    expect(product?.nutrients.kcal).toBe(100)
  })
  it('convierte unidades', () => {
    expect(parseProduct(response({ nutrients: { salt: { value: 107, unit: 'mg' } } }))?.nutrients.salt).toBe(0.11)
    expect(parseProduct(response({ nutrients: { salt: { value: 1, unit: 'cucharadas' } } }))?.nutrients.salt).toBeNull()
  })
  it('lo que falta es null, no cero, y lo estimado cuenta como que falta', () => {
    const product = parseProduct(
      response({ nutrients: { fiber: undefined, proteins: { value: 6, unit: 'g', source: 'estimate' } } }),
    )
    expect(product?.nutrients.fiber).toBeNull()
    expect(product?.nutrients.protein).toBeNull()
    expect(product?.complete).toBe(false)
  })
  it.each([{ per: 'serving' }, { preparation: 'prepared' }])('ignora los nutrientes con %o', (set) => {
    const product = parseProduct(response({ set }))
    expect(product?.name).toBe('Nutella')
    expect(product?.nutrients.kcal).toBeNull()
    expect(product?.complete).toBe(false)
  })
  it('detecta bebidas y su ración', () => {
    const product = parseProduct(response({ product: { serving_quantity: 330, serving_quantity_unit: 'ml' } }))
    expect(product).toMatchObject({ baseUnit: 'ml', servingAmount: 330 })
  })
  it('descarta valores imposibles', () => {
    expect(parseProduct(response({ nutrients: { proteins: { value: 900, unit: 'g' } } }))?.nutrients.protein).toBeNull()
  })
  it('sin nutrición sigue dando el nombre', () => {
    expect(parseProduct({ product: { product_name: 'Pan' } })).toMatchObject({ name: 'Pan', complete: false })
  })
  it('una respuesta irreconocible es null', () => {
    expect(parseProduct({ foo: 1 })).toBeNull()
    expect(parseProduct('x')).toBeNull()
  })
})

describe('createProductLookup', () => {
  it('fija la versión y pregunta una sola vez por código', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => json(nutella))
    const lookup = createProductLookup(fetcher)
    const [first, second] = await Promise.all([lookup('3017620422003'), lookup('3017620422003')])
    expect(first).toEqual(second)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(String(fetcher.mock.calls[0]?.[0])).toContain('/api/v3.6/product/3017620422003?fields=')
  })
  it('404 es "no está"', async () => {
    expect(await createProductLookup(async () => json({}, 404))('1')).toBeNull()
  })
  it('un fallo se distingue, no se reintenta solo y se puede volver a pedir', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => json({}, 503))
    const lookup = createProductLookup(fetcher)
    await expect(lookup('1')).rejects.toBeInstanceOf(ProductLookupError)
    expect(fetcher).toHaveBeenCalledTimes(1)
    await expect(lookup('1')).rejects.toBeInstanceOf(ProductLookupError)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
  it('se rinde a los 8 segundos', async () => {
    vi.useFakeTimers()
    const lookup = createProductLookup(
      (_url, init) => new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('abort')))),
    )
    const result = expect(lookup('1')).rejects.toBeInstanceOf(ProductLookupError)
    await vi.advanceTimersByTimeAsync(8000)
    await result
    vi.useRealTimers()
  })
})
