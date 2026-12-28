import { Flashlight, FlashlightOff, Keyboard, X } from 'lucide-react'
import { useState } from 'react'
import { parseTyped } from '@/domain/barcode'
import { Button, Field, IconButton, useTitle } from '@/ui'
import { useCamera, type CameraState } from '../useCamera'

const MESSAGES: Record<CameraState, string> = {
  starting: 'Abriendo la cámara…',
  scanning: 'Apunta al código de barras',
  denied:
    'La app no tiene permiso para usar la cámara. Actívalo en los ajustes del navegador para esta página (en iPhone: Ajustes → Apps → Safari → Cámara) y vuelve a abrir el escáner. Mientras, puedes escribir el código.',
  unavailable: 'No se ha podido abrir la cámara. Puede que otra app la esté usando. Puedes escribir el código.',
}

export function ScannerView({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  useTitle('Escanear')
  const { videoRef, state, torch, toggleTorch } = useCamera(onCode)
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const working = state === 'starting' || state === 'scanning'

  return (
    <main className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <h1 className="sr-only">Escanear un código de barras</h1>
      <video ref={videoRef} muted playsInline aria-hidden className="absolute inset-0 size-full object-cover" />
      <div className="relative flex justify-between p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <IconButton icon={X} label="Cerrar" onClick={onClose} className="bg-black/60" />
        {torch !== null && (
          <IconButton
            icon={torch ? FlashlightOff : Flashlight}
            label={torch ? 'Apagar la linterna' : 'Encender la linterna'}
            onClick={() => void toggleTorch()}
            className="bg-black/60"
          />
        )}
      </div>
      <div className="relative flex flex-1 items-center justify-center p-6">
        {working && <div aria-hidden className="h-40 w-full max-w-80 rounded-panel border-3 border-white" />}
      </div>
      <div className="relative mx-auto w-full max-w-120 space-y-4 bg-black/75 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p role="status" className="text-center">
          {MESSAGES[state]}
        </p>
        {typing ? (
          <form
            noValidate
            className="space-y-3 text-text [&_label]:text-white [&_p]:rounded-control [&_p]:bg-surface [&_p]:px-3 [&_p]:py-2"
            onSubmit={(event) => {
              event.preventDefault()
              const code = parseTyped(text)
              if (code) onCode(code)
              else setError('Ese código no es válido. Copia todas las cifras que hay debajo de las barras.')
            }}
          >
            <Field
              label="Código de barras"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={text}
              error={error}
              onChange={(event) => {
                setText(event.target.value)
                setError('')
              }}
            />
            <Button type="submit" block>
              Buscar
            </Button>
          </form>
        ) : (
          <Button block variant="secondary" icon={Keyboard} onClick={() => setTyping(true)}>
            Escribir el código
          </Button>
        )}
      </div>
    </main>
  )
}
