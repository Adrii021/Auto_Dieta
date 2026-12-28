import { z } from 'zod'
import { MAX_AMOUNT, parseDecimal } from './numbers'
import { round2 } from './nutrition'

const NOT_A_NUMBER = 'Escribe un número'

/** Número obligatorio escrito como texto, con coma o punto. */
export const requiredNumber = (min: number, max: number, message: string) =>
  z.string().transform((text, ctx) => {
    const value = parseDecimal(text)
    if (value !== null && round2(value) >= min && value <= max) return round2(value)
    ctx.addIssue({ code: 'custom', message: value === null ? NOT_A_NUMBER : message })
    return z.NEVER
  })

/** Número opcional: vacío es null (desconocido), no 0. */
export const optionalNumber = (min: number, max: number, message: string) =>
  z.string().transform((text, ctx) => {
    if (!text.trim()) return null
    const value = parseDecimal(text)
    if (value !== null && round2(value) >= min && value <= max) return round2(value)
    ctx.addIssue({ code: 'custom', message: value === null ? NOT_A_NUMBER : message })
    return z.NEVER
  })

export const amountSchema = requiredNumber(0.01, MAX_AMOUNT, 'Escribe una cantidad mayor que 0')
