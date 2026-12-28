import { createReadConfirmer, isVariableWeight, parseScanned, parseTyped } from './barcode'

describe('parseScanned', () => {
  it('EAN-13 válido, conservando ceros iniciales', () => {
    expect(parseScanned('3017620422003', 'ean_13')).toBe('3017620422003')
    expect(parseScanned('0036000291452', 'ean_13')).toBe('0036000291452')
  })
  it('rechaza un dígito de control malo', () => {
    expect(parseScanned('3017620422004', 'ean_13')).toBeNull()
  })
  it('EAN-8', () => expect(parseScanned('96385074', 'ean_8')).toBe('96385074'))
  it('UPC-A pasa a EAN-13', () => expect(parseScanned('036000291452', 'upc_a')).toBe('0036000291452'))
  it.each([
    ['04252614', '0042100005264'], // última cifra 0-2: 0 42100 00526 4
    ['01234531', '0012300000451'], // 3
    ['01234543', '0012340000053'], // 4
    ['01234565', '0012345000065'], // 5-9
  ])('UPC-E %s se expande', (upce, ean13) => expect(parseScanned(upce, 'upc_e')).toBe(ean13))
  it('rechaza formatos desconocidos y texto', () => {
    expect(parseScanned('hola', 'qr_code')).toBeNull()
  })
})

describe('parseTyped', () => {
  it('admite espacios', () => expect(parseTyped('3 017620 422003')).toBe('3017620422003'))
  it('admite 12 cifras', () => expect(parseTyped('036000291452')).toBe('0036000291452'))
  it('con 8 cifras prueba EAN-8 y luego UPC-E', () => {
    expect(parseTyped('96385074')).toBe('96385074')
    expect(parseTyped('04252614')).toBe('0042100005264')
  })
  it('rechaza lo demás', () => {
    expect(parseTyped('123')).toBeNull()
    expect(parseTyped('3017620422004')).toBeNull()
  })
})

describe('isVariableWeight', () => {
  it('solo EAN-13 que empieza por 2', () => {
    expect(isVariableWeight('2012345678900')).toBe(true)
    expect(isVariableWeight('20123451')).toBe(false)
    expect(isVariableWeight('3017620422003')).toBe(false)
  })
})

describe('createReadConfirmer', () => {
  it('exige dos lecturas iguales seguidas', () => {
    const confirm = createReadConfirmer()
    expect(confirm('a')).toBeNull()
    expect(confirm('b')).toBeNull()
    expect(confirm('a')).toBeNull()
    expect(confirm('a')).toBe('a')
  })
})
