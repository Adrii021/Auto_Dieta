import { readFileSync } from 'node:fs'
import { test as base, expect, type BrowserContext, type Page } from '@playwright/test'
import { createSupabase } from './supabase.ts'

type Supabase = Awaited<ReturnType<typeof createSupabase>>

interface ProductApi {
  /** Códigos pedidos a Open Food Facts, en orden. */
  requests: string[]
  down: boolean
}

export const NUTELLA = '3017620422003'
const nutella = readFileSync('tests/fixtures/off-nutella-3017620422003.json', 'utf8')

async function mockProducts(context: BrowserContext): Promise<ProductApi> {
  const api: ProductApi = { requests: [], down: false }
  await context.route('https://world.openfoodfacts.org/**', (route) => {
    const code = new URL(route.request().url()).pathname.split('/').pop() ?? ''
    api.requests.push(code)
    const headers = { 'access-control-allow-origin': '*' }
    if (api.down) return route.fulfill({ status: 503, headers })
    return code === NUTELLA
      ? route.fulfill({ headers, contentType: 'application/json', body: nutella })
      : route.fulfill({ status: 404, headers, json: { status: 'failure' } })
  })
  return api
}

export const test = base.extend<{ supabase: Supabase; products: ProductApi; problems: string[] }>({
  supabase: [
    async ({ context }, use) => {
      const supabase = await createSupabase()
      await supabase.attach(context)
      await use(supabase)
      await context.unrouteAll({ behavior: 'ignoreErrors' })
      await supabase.close()
    },
    { auto: true },
  ],
  products: [async ({ context }, use) => use(await mockProducts(context)), { auto: true }],
  // Ningún test pasa si la app ha lanzado una excepción
  problems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(error.message))
      await use(problems)
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

export const PASSWORD = 'una-clave-larga'

export async function signUp(page: Page, email = 'ana@example.com') {
  await page.goto('./#/crear-cuenta')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
}

export async function setTarget(page: Page) {
  await expect(page.getByRole('heading', { name: '¿Cuál es tu objetivo diario?' })).toBeVisible()
  await page.getByLabel('Calorías').fill('2.200')
  await page.getByLabel('Proteínas').fill('150')
  await page.getByLabel('Carbohidratos').fill('220')
  await page.getByLabel('Grasas').fill('70')
  await page.getByRole('button', { name: 'Continuar' }).click()
}

/** Cuenta nueva con objetivo y las comidas propuestas. */
export async function start(page: Page, email?: string) {
  await signUp(page, email)
  await setTarget(page)
  await page.getByRole('button', { name: 'Empezar' }).click()
  await expect(page.getByText('Te faltan 2.200 kcal')).toBeAttached()
}

export async function createFood(page: Page, food: { name: string; kcal: string; protein: string; carbs: string; fat: string }) {
  await page.goto('./#/alimentos/nuevo')
  await page.getByLabel('Nombre', { exact: true }).fill(food.name)
  await page.getByLabel('Energía').fill(food.kcal)
  await page.getByLabel('Grasas').fill(food.fat)
  await page.getByLabel('Hidratos de carbono').fill(food.carbs)
  await page.getByLabel('Proteínas').fill(food.protein)
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByRole('link', { name: 'Añadir al diario' })).toBeVisible()
}

export const YOGURT = { name: 'Yogur natural', kcal: '60', protein: '4', carbs: '5', fat: '3' }

export const meal = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
export const mealTotal = (page: Page, name: string, total: string) =>
  meal(page, name).getByRole('paragraph').filter({ hasText: total })
export const panel = (page: Page) => page.getByRole('dialog')
