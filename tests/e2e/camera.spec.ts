import { resolve } from 'node:path'
import { writeBarcodeVideo } from './barcodeVideo.ts'
import { expect, NUTELLA, panel, start, test } from './fixtures.ts'

const VIDEO = resolve('test-results/barcode.y4m')
writeBarcodeVideo(VIDEO, NUTELLA)

test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-video-capture=${VIDEO}`,
    ],
  },
})

test('la cámara lee el código; la segunda vez va directa a la cantidad', async ({ page, products }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    if (!/^(http:\/\/localhost|https:\/\/supabase\.test|https:\/\/world\.openfoodfacts\.org|blob:|data:)/.test(request.url())) {
      outside.push(request.url())
    }
  })
  await start(page)
  await page.getByRole('link', { name: 'Escanear', exact: true }).click()
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Nutella', { timeout: 15_000 })
  await page.getByRole('button', { name: 'Guardar y poner cantidad' }).click()
  await panel(page).getByRole('button', { name: /^Añadir a/ }).click()
  await expect(page.getByText('Te faltan 1.661 kcal')).toBeAttached()

  // Escanear (1) y añadir (2)
  await page.getByRole('link', { name: 'Escanear', exact: true }).click()
  await panel(page).getByRole('button', { name: /^Añadir a/ }).click({ timeout: 15_000 })
  await expect(page.getByText('Te faltan 1.122 kcal')).toBeAttached()
  expect(products.requests).toEqual([NUTELLA])
  expect(outside).toEqual([]) // el .wasm sale de la propia app, no de un CDN
})
