import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { parseScanned } from '@/domain/barcode'

// Desde la propia app, no desde un CDN
prepareZXingModule({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
})

const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })

/** El primer código válido de la imagen, ya normalizado. */
export async function detectCode(image: HTMLVideoElement | ImageBitmap): Promise<string | null> {
  for (const { rawValue, format } of await detector.detect(image)) {
    const code = parseScanned(rawValue, format)
    if (code) return code
  }
  return null
}
