import { APP_NAME } from '@/config/app'
import { toDayKey } from '@/domain/dates'
import { fetchEverything } from './api'

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export async function exportData(): Promise<void> {
  const data = { app: APP_NAME, version: __APP_VERSION__, exported_at: new Date().toISOString(), ...(await fetchEverything()) }
  const file = new File([JSON.stringify(data, null, 2)], `auto-dieta-${toDayKey()}.json`, { type: 'application/json' })

  // En el iPhone la app instalada no descarga archivos: se guarda desde el menú de compartir
  const standaloneIos = 'standalone' in navigator && navigator.standalone === true
  if (standaloneIos && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  download(file)
}
