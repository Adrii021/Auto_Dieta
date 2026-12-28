import { z } from 'zod'
import { requiredNumber } from '@/domain/form'

const macro = requiredNumber(0, 2000, 'Como mucho 2000 g')

export const targetSchema = z.object({
  kcal: requiredNumber(1, 10000, 'Entre 1 y 10.000 kcal'),
  protein: macro,
  carbs: macro,
  fat: macro,
})
export type TargetFormInput = z.input<typeof targetSchema>
