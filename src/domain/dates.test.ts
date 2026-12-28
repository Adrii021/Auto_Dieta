import { addDays, dayLabel, isDayKey, toDayKey } from './dates'

describe('toDayKey', () => {
  it('a las 00:30 en Madrid cuenta para ese día, no para el anterior', () => {
    const instant = new Date('2026-12-28T23:30:00Z')
    expect(instant.toISOString().slice(0, 10)).toBe('2026-12-28')
    expect(toDayKey(instant)).toBe('2026-12-29')
  })
})

describe('addDays', () => {
  it('cruza meses, años y cambios de hora', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30')
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26')
    expect(addDays('2026-10-26', -1)).toBe('2026-10-25')
  })
})

describe('isDayKey', () => {
  it('valida fechas reales', () => {
    expect(isDayKey('2026-02-28')).toBe(true)
    expect(isDayKey('2026-02-30')).toBe(false)
    expect(isDayKey('hoy')).toBe(false)
  })
})

describe('dayLabel', () => {
  it('nombra hoy, ayer y mañana', () => {
    expect(dayLabel('2026-12-28', '2026-12-28')).toBe('Hoy, lun 28 dic')
    expect(dayLabel('2026-12-27', '2026-12-28')).toBe('Ayer, dom 27 dic')
    expect(dayLabel('2026-12-29', '2026-12-28')).toBe('Mañana, mar 29 dic')
    expect(dayLabel('2026-12-01', '2026-12-28')).toBe('Mar 1 dic')
    expect(dayLabel('2025-12-01', '2026-12-28')).toBe('Lun 1 dic 2025')
  })
})
