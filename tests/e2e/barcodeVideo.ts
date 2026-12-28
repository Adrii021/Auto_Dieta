import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
const flip = (bits: string) => bits.replace(/./g, (bit) => (bit === '0' ? '1' : '0'))
const reverse = (bits: string) => [...bits].reverse().join('')

function modules(ean13: string): string {
  const digits = [...ean13].map(Number)
  const parity = PARITY[digits[0] ?? 0] ?? ''
  const left = digits.slice(1, 7).map((digit, i) => (parity[i] === 'L' ? L[digit] : reverse(flip(L[digit] ?? ''))))
  const right = digits.slice(7).map((digit) => flip(L[digit] ?? ''))
  return `101${left.join('')}01010${right.join('')}101`
}

/** Vídeo sin comprimir con un EAN-13 dibujado, para la cámara falsa de Chromium. */
export function writeBarcodeVideo(path: string, ean13: string) {
  const [width, height, scale] = [640, 480, 4]
  const bars = modules(ean13)
  const x0 = Math.floor((width - bars.length * scale) / 2)
  const luma = Buffer.alloc(width * height, 235)
  for (let y = 140; y < 340; y++) {
    for (let x = 0; x < bars.length * scale; x++) {
      if (bars[Math.floor(x / scale)] === '1') luma[y * width + x0 + x] = 16
    }
  }
  const frame = Buffer.concat([Buffer.from('FRAME\n'), luma, Buffer.alloc((width * height) / 2, 128)])
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, Buffer.concat([Buffer.from(`YUV4MPEG2 W${width} H${height} F10:1 Ip A1:1 C420\n`), frame, frame]))
}
