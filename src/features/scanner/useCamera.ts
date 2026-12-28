import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { createReadConfirmer } from '@/domain/barcode'

export type CameraState = 'starting' | 'scanning' | 'denied' | 'unavailable'

const FRAME_MS = 125

interface TorchCapabilities extends MediaTrackCapabilities {
  torch?: boolean
}

/** Enciende la cámara trasera y avisa del primer código confirmado. Se apaga al salir o en segundo plano. */
export function useCamera(onCode: (code: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const [state, setState] = useState<CameraState>('starting')
  const [torch, setTorch] = useState<boolean | null>(null)
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible')
  const report = useEffectEvent(onCode)

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  useEffect(() => {
    if (!visible) return
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined

    const stop = () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
      trackRef.current = null
      setTorch(null)
    }

    const start = async () => {
      const video = videoRef.current
      if (!video) return
      // Sin HTTPS el navegador ni siquiera ofrece la cámara
      if (!('mediaDevices' in navigator)) throw new DOMException('Sin cámara', 'NotFoundError')
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      // `stopped` puede haber cambiado durante la espera
      if (isStopped()) return stop()
      const [track] = stream.getVideoTracks()
      trackRef.current = track ?? null
      const capabilities: TorchCapabilities | undefined = track?.getCapabilities?.()
      setTorch(capabilities?.torch ? false : null)

      video.srcObject = stream
      await video.play()
      const { detectCode } = await import('./detector')
      if (isStopped()) return stop()
      setState('scanning')

      const confirm = createReadConfirmer()
      const read = async () => {
        const startedAt = performance.now()
        // Un fotograma ilegible no debe parar el escáner
        const code = await detectCode(video).catch(() => null)
        if (isStopped()) return
        const confirmed = code && confirm(code)
        if (confirmed) {
          navigator.vibrate?.(50)
          stop()
          report(confirmed)
          return
        }
        // La siguiente lectura espera a que acabe esta: nunca se solapan
        timer = setTimeout(() => void read(), Math.max(0, FRAME_MS - (performance.now() - startedAt)))
      }
      void read()
    }
    const isStopped = () => stopped

    start().catch((error: unknown) => {
      if (stopped) return
      stop()
      setState(error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'unavailable')
    })
    return stop
  }, [visible])

  const toggleTorch = useCallback(async () => {
    const next = !torch
    try {
      await trackRef.current?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      setTorch(next)
    } catch {
      setTorch(null)
    }
  }, [torch])

  return { videoRef, state, torch, toggleTorch }
}
