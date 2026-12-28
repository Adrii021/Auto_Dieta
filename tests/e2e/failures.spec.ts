import { createFood, expect, meal, mealTotal, NUTELLA, panel, start, test, YOGURT } from './fixtures.ts'

test('si el servidor falla, se revierte y se puede reintentar', async ({ page, supabase }) => {
  await start(page)
  await createFood(page, YOGURT)
  await page.getByRole('link', { name: 'Añadir al diario' }).click()
  await panel(page).getByLabel('Comida').selectOption('Cena')
  supabase.state.failWrites = true
  await panel(page).getByRole('button', { name: 'Añadir a Cena' }).click()
  await expect(page.getByText('No hay respuesta del servidor')).toBeVisible()
  await expect(page.getByText('Te faltan 2.200 kcal')).toBeAttached()

  supabase.state.failWrites = false
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(mealTotal(page, 'Cena', '60 kcal')).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect((await supabase.db.query('select * from diary_entries')).rows).toHaveLength(1)
})

test('si Open Food Facts no responde, alta manual con el código puesto', async ({ page, products }) => {
  products.down = true
  await start(page)
  await page.goto('./#/escanear')
  await page.getByRole('button', { name: 'Escribir el código' }).click()
  await page.getByLabel('Código de barras').fill('3017620422004')
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(page.getByText('Ese código no es válido')).toBeVisible()
  await page.getByLabel('Código de barras').fill(NUTELLA)
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(page.getByText('Open Food Facts no responde ahora')).toBeVisible()
  await expect(page.getByText(`Código de barras: ${NUTELLA}`)).toBeVisible()
  expect(products.requests).toHaveLength(1)
})

test('peso variable: ofrece guardar sin código', async ({ page }) => {
  await start(page)
  await page.goto('./#/escanear')
  await page.getByRole('button', { name: 'Escribir el código' }).click()
  await page.getByLabel('Código de barras').fill('2012345678903')
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(page.getByLabel('Guardar sin código (recomendado)')).toBeChecked()
})

test.describe('sin conexión', () => {
  test.use({ serviceWorkers: 'allow' })

  test('abre con los últimos datos y avisa al guardar sin perder lo escrito', async ({ page, context }) => {
    await start(page)
    await createFood(page, YOGURT)
    await page.goto('./#/')
    await expect(meal(page, 'Cena')).toBeVisible()
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.waitForTimeout(1500) // la caché se escribe con un segundo de retraso

    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText('Sin conexión. Ves los últimos datos guardados.')).toBeVisible()
    await meal(page, 'Cena').getByRole('link', { name: /Añadir/ }).click()
    await panel(page).getByRole('button', { name: /Yogur/ }).click()
    await panel(page).getByLabel('Cantidad').fill('130')
    await panel(page).getByRole('button', { name: 'Añadir a Cena' }).click()
    await expect(panel(page).getByRole('alert')).toContainText('sin conexión')
    await expect(panel(page).getByLabel('Cantidad')).toHaveValue('130')

    await context.setOffline(false)
    await panel(page).getByRole('button', { name: 'Añadir a Cena' }).click()
    await expect(mealTotal(page, 'Cena', '78 kcal')).toBeVisible()
  })
})

test('al abrir, la copia guardada se actualiza con lo que hay en el servidor', async ({ page, supabase }) => {
  await start(page)
  await createFood(page, YOGURT)
  await page.goto('./#/')
  await expect(meal(page, 'Cena')).toBeVisible()
  await page.waitForTimeout(1500) // la caché se escribe con un segundo de retraso

  await supabase.db.exec(`
    insert into diary_entries (user_id, entry_date, meal_id, name, amount, unit, kcal, protein_g, carbs_g, fat_g)
    select user_id, (now() at time zone 'Europe/Madrid')::date, id, 'Desde otro móvil', 1, 'g', 200, 0, 0, 0
    from meals where name = 'Cena'`)
  await page.reload()
  await mealTotal(page, 'Cena', '200 kcal').waitFor()
})
