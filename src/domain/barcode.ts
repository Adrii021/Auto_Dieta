/** Los códigos son texto: pueden empezar por 0. */

/** Dígito de control GS1, igual para EAN-8, UPC-A, EAN-13 y GTIN-14. */
export function hasValidCheckDigit(code: string): boolean {
  if (!/^\d{8,14}$/.test(code)) return false
  const digits = [...code].map(Number).reverse()
  const total = digits.reduce((acc, digit, index) => acc + digit * (index % 2 === 0 ? 1 : 3), 0)
  return total % 10 === 0
}

function validOrNull(code: string): string | null {
  return hasValidCheckDigit(code) ? code : null
}

const fromUpcA = (code: string) => (/^\d{12}$/.test(code) ? validOrNull(`0${code}`) : null)

/** UPC-E (8 cifras, con sistema y control) → UPC-A → EAN-13. */
function fromUpcE(code: string): string | null {
  const match = /^([01])(\d)(\d)(\d)(\d)(\d)(\d)(\d)$/.exec(code)
  if (!match) return null
  const [, system, a, b, c, d, e, last, check] = match
  let body: string
  if (last === '0' || last === '1' || last === '2') body = `${a}${b}${last}0000${c}${d}${e}`
  else if (last === '3') body = `${a}${b}${c}00000${d}${e}`
  else if (last === '4') body = `${a}${b}${c}${d}00000${e}`
  else body = `${a}${b}${c}${d}${e}0000${last}`
  return fromUpcA(`${system}${body}${check}`)
}

/** Normaliza lo que lee la cámara. null si el formato o el dígito de control no valen. */
export function parseScanned(raw: string, format: string): string | null {
  switch (format) {
    case 'ean_13':
      return /^\d{13}$/.test(raw) ? validOrNull(raw) : fromUpcA(raw)
    case 'ean_8':
      return /^\d{8}$/.test(raw) ? validOrNull(raw) : null
    case 'upc_a':
      return /^\d{13}$/.test(raw) ? validOrNull(raw) : fromUpcA(raw)
    case 'upc_e':
      return fromUpcE(raw) ?? fromUpcA(raw) ?? (/^\d{13}$/.test(raw) ? validOrNull(raw) : null)
    default:
      return null
  }
}

/** Normaliza un código escrito a mano. */
export function parseTyped(text: string): string | null {
  const code = text.replace(/[\s-]/g, '')
  if (/^\d{8}$/.test(code)) return validOrNull(code) ?? fromUpcE(code)
  if (/^\d{12}$/.test(code)) return fromUpcA(code)
  if (/^\d{13,14}$/.test(code)) return validOrNull(code)
  return null
}

/** Etiquetas que imprime la propia tienda: el código puede cambiar en cada compra. */
export function isVariableWeight(code: string): boolean {
  return code.length === 13 && code.startsWith('2')
}

/** Da por buena una lectura cuando sale dos veces seguidas. */
export function createReadConfirmer(): (code: string) => string | null {
  let previous: string | null = null
  return (code) => {
    const confirmed = code === previous
    previous = code
    return confirmed ? code : null
  }
}
