import { createFood, expect, meal, mealTotal, NUTELLA, panel, PASSWORD, setTarget, signUp, start, test, YOGURT } from './fixtures.ts'

test('recorrido completo', async ({ page, products }) => {
  await signUp(page)
  await setTarget(page)

  // Quitar una comida y añadir otra
  await page.getByRole('button', { name: 'Quitar Almuerzo' }).click()
  await page.getByRole('button', { name: 'Añadir comida' }).click()
  await page.getByLabel('Nombre de la comida 5').fill('Pre-entreno')
  await page.getByRole('button', { name: 'Empezar' }).click()
  await expect(meal(page, 'Pre-entreno')).toBeVisible()
  await expect(meal(page, 'Almuerzo')).toHaveCount(0)
  await expect(page.getByText('Te faltan 2.200 kcal')).toBeAttached()

  // Código escrito a mano → revisar y guardar → cantidad
  const typeCode = async () => {
    await page.getByRole('link', { name: 'Escanear', exact: true }).click()
    await page.getByRole('button', { name: 'Escribir el código' }).click()
    await page.getByLabel('Código de barras').fill(NUTELLA)
    await page.getByRole('button', { name: 'Buscar' }).click()
  }
  await typeCode()
  await expect(page.getByRole('textbox', { name: 'Nombre', exact: true })).toHaveValue('Nutella')
  await expect(page.getByLabel('Energía')).toHaveValue('539')
  await expect(page.getByText('Comprueba que coinciden con la etiqueta')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar y poner cantidad' }).click()

  await panel(page).getByLabel('Cantidad').fill('125')
  await expect(panel(page).getByText('Te quedarían 1.526 kcal')).toBeVisible()
  await panel(page).getByLabel('Comida').selectOption('Pre-entreno')
  await panel(page).getByRole('button', { name: 'Añadir a Pre-entreno' }).click()
  await expect(panel(page)).toHaveCount(0)
  await expect(page.getByText('Te faltan 1.526 kcal')).toBeAttached()
  await expect(mealTotal(page, 'Pre-entreno', '674 kcal')).toBeVisible()

  // El mismo código otra vez: directo a la cantidad, con la última puesta y sin peticiones externas
  expect(products.requests).toEqual([NUTELLA])
  await page.reload()
  await typeCode()
  await expect(panel(page).getByLabel('Cantidad')).toHaveValue('125')
  expect(products.requests).toEqual([NUTELLA])
  await page.goBack()

  // Editar
  await meal(page, 'Pre-entreno').getByRole('link', { name: /Nutella/ }).click()
  await panel(page).getByLabel('Cantidad').fill('100')
  await panel(page).getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Te faltan 1.661 kcal')).toBeAttached()

  // Eliminar y deshacer
  await meal(page, 'Pre-entreno').getByRole('link', { name: /Nutella/ }).click()
  await panel(page).getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByText('Te faltan 2.200 kcal')).toBeAttached()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Te faltan 1.661 kcal')).toBeAttached()
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(page.getByText('Te faltan 1.661 kcal')).toBeAttached()

  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
})

test('un alimento conocido se apunta en 3 toques y se puede repetir al día siguiente', async ({ page }) => {
  await start(page)
  await createFood(page, YOGURT)
  await page.goto('./#/')
  await meal(page, 'Cena').getByRole('link', { name: /Añadir/ }).click()
  await panel(page).getByRole('button', { name: /Yogur natural/ }).click()
  await panel(page).getByRole('button', { name: 'Añadir a Cena' }).click()
  await expect(mealTotal(page, 'Cena', '60 kcal')).toBeVisible()

  await page.getByRole('button', { name: 'Día siguiente' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Mañana')
  await page.getByRole('button', { name: /Repetir la de ayer.*Cena/ }).click()
  await expect(mealTotal(page, 'Cena', '60 kcal')).toBeVisible()
  await expect(page.getByRole('button', { name: /Repetir/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Volver a hoy' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hoy')
})

test('receta con dos raciones', async ({ page }) => {
  await start(page)
  await createFood(page, YOGURT)
  await page.goto('./#/recetas/nueva')
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Bol de yogur')
  await page.getByLabel('Raciones que salen').fill('2')
  await page.getByRole('button', { name: 'Añadir ingrediente' }).click()
  await panel(page).getByRole('button', { name: /Yogur natural/ }).click()
  await page.getByLabel('Cantidad de Yogur natural').fill('250')
  await expect(page.getByRole('row', { name: /Energía 75 kcal 150 kcal/ })).toBeVisible()
  await page.getByRole('button', { name: 'Guardar receta' }).click()
  await page.getByRole('link', { name: 'Añadir al diario' }).click()
  await panel(page).getByRole('button', { name: /^Añadir a/ }).click()
  await expect(page.getByText('Te faltan 2.125 kcal')).toBeAttached()
  await expect(page.getByText('1 ración')).toBeVisible()
})

test('al crear un ingrediente desde la receta no se pierde lo escrito', async ({ page }) => {
  await start(page)
  await page.goto('./#/recetas/nueva')
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Tortilla')
  await page.getByRole('button', { name: 'Añadir ingrediente' }).click()
  await panel(page).getByRole('button', { name: 'Crear' }).click()
  await page.getByRole('textbox', { name: 'Nombre', exact: true }).fill('Huevo')
  await page.getByLabel('Energía').fill('150')
  await page.getByLabel('Grasas').fill('11')
  await page.getByLabel('Hidratos de carbono').fill('0,5')
  await page.getByLabel('Proteínas').fill('12,5')
  await page.getByRole('button', { name: 'Guardar y añadir' }).click()
  await expect(page.getByRole('textbox', { name: 'Nombre', exact: true })).toHaveValue('Tortilla')
  await expect(page.getByLabel('Cantidad de Huevo')).toHaveValue('100')
})

test('dos cuentas en el mismo móvil no se ven', async ({ page }) => {
  await start(page, 'ana@example.com')
  await createFood(page, YOGURT)
  await page.waitForTimeout(1200) // la caché se escribe con un segundo de retraso
  await page.goto('./#/ajustes')
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()

  const stored = await page.evaluate(async () => {
    const keys = await new Promise<IDBValidKey[]>((resolve) => {
      const open = indexedDB.open('keyval-store')
      open.onsuccess = () => {
        const request = open.result.transaction('keyval').objectStore('keyval').getAllKeys()
        request.onsuccess = () => resolve(request.result)
      }
    })
    return [...keys.map(String), ...Object.keys(localStorage)]
  })
  expect(stored).toEqual([])

  await start(page, 'eva@example.com')
  await page.goto('./#/alimentos')
  await expect(page.getByText('Aún no tienes alimentos')).toBeVisible()
})

test('primeros pasos: se retoman donde se dejaron', async ({ page }) => {
  await signUp(page)
  await setTarget(page)
  await expect(page.getByRole('heading', { name: '¿Qué comidas haces al día?' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '¿Qué comidas haces al día?' })).toBeVisible()
  await page.getByRole('button', { name: 'Empezar' }).click()
  await expect(meal(page, 'Desayuno')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Desayuno' })).toHaveCount(1)
})

test('acceso: errores claros', async ({ page, supabase }) => {
  await signUp(page)
  await setTarget(page)
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await page.getByLabel('Email').fill('ana@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('otra')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toHaveText('El email o la contraseña no son correctos.')

  supabase.state.signupOpen = false
  await signUp(page, 'nuevo@example.com')
  await expect(page.getByRole('alert')).toContainText('El registro está cerrado')

  await page.goto('./#/entrar')
  await page.getByLabel('Email').fill('ana@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: '¿Qué comidas haces al día?' })).toBeVisible()
})

test('mis comidas: quitar una conserva los días en que se usó', async ({ page }) => {
  await start(page)
  await createFood(page, YOGURT)
  await page.goto('./#/')
  await meal(page, 'Merienda').getByRole('link', { name: /Añadir/ }).click()
  await panel(page).getByRole('button', { name: /Yogur/ }).click()
  await panel(page).getByRole('button', { name: 'Añadir a Merienda' }).click()
  await expect(mealTotal(page, 'Merienda', '60 kcal')).toBeVisible()

  await page.goto('./#/ajustes/comidas')
  await page.getByRole('button', { name: 'Quitar Merienda' }).click()
  await page.getByLabel('Nombre de la comida 1').fill('Primera')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Comidas guardadas')).toBeVisible()
  await page.goto('./#/')
  await expect(meal(page, 'Primera')).toBeVisible()
  await expect(mealTotal(page, 'Merienda', '60 kcal')).toBeVisible()
  await page.getByRole('button', { name: 'Día siguiente' }).click()
  await expect(meal(page, 'Primera')).toBeVisible()
  await expect(meal(page, 'Merienda')).toHaveCount(0)
})

test('eliminar la cuenta pide escribir ELIMINAR y lo borra todo', async ({ page, supabase }) => {
  await start(page)
  await page.goto('./#/ajustes')
  await page.getByRole('button', { name: 'Eliminar cuenta' }).click()
  const confirm = panel(page).getByRole('button', { name: 'Eliminar mi cuenta para siempre' })
  await expect(confirm).toBeDisabled()
  await panel(page).getByLabel('Escribe ELIMINAR para confirmar').fill('ELIMINAR')
  await confirm.click()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  expect((await supabase.db.query('select * from meals')).rows).toEqual([])
})

test('exportar mis datos', async ({ page }) => {
  await start(page)
  await createFood(page, YOGURT)
  await page.goto('./#/ajustes')
  // Se lee el contenido en la página: en Windows el archivo descargado puede quedar bloqueado un momento
  const content = page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const original = URL.createObjectURL.bind(URL)
        URL.createObjectURL = (blob: Blob) => {
          void blob.text().then(resolve)
          return original(blob)
        }
      }),
  )
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar mis datos' }).click()
  expect((await download).suggestedFilename()).toMatch(/^auto-dieta-\d{4}-\d{2}-\d{2}\.json$/)
  const data = JSON.parse(await content) as { foods: { name: string }[]; meals: unknown[] }
  expect(data.foods.map(({ name }) => name)).toEqual(['Yogur natural'])
  expect(data.meals).toHaveLength(5)
})
