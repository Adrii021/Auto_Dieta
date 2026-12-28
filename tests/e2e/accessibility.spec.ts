import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { createFood, expect, meal, panel, start, test, YOGURT } from './fixtures.ts'

async function check(page: Page, where: string) {
  // Con una transición a medias el contraste sale mal
  await page.waitForTimeout(600)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => `${where}: ${id} ${nodes.map((node) => node.target.join(' ')).join(' | ')}`)).toEqual([])
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, `${where}: desborda a lo ancho`).toBeLessThanOrEqual(0)
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`accesibilidad y ancho de 360 px, tema ${colorScheme}`, async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 360, height: 740 })
    await page.emulateMedia({ colorScheme })
    await page.goto('./#/entrar')
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
    await check(page, 'entrar')
    await start(page)
    await createFood(page, { ...YOGURT, name: 'Yogur natural cremoso con un nombre larguísimo de esos que no caben en una línea' })
    await check(page, 'alimento')
    await page.goto('./#/')
    await meal(page, 'Cena').getByRole('link', { name: /Añadir/ }).click()
    await expect(panel(page).getByRole('button', { name: /Yogur/ })).toBeVisible()
    await check(page, 'añadir')
    await panel(page).getByRole('button', { name: /Yogur/ }).click()
    await expect(panel(page).getByLabel('Cantidad')).toBeVisible()
    await check(page, 'cantidad')
    await panel(page).getByRole('button', { name: 'Añadir a Cena' }).click()
    await expect(panel(page)).toHaveCount(0)
    await check(page, 'hoy')
    for (const path of ['alimentos', 'recetas', 'alimentos/nuevo', 'recetas/nueva', 'ajustes', 'ajustes/objetivo', 'ajustes/comidas', 'escanear']) {
      await page.goto(`./#/${path}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
      await check(page, path)
    }
  })
}
