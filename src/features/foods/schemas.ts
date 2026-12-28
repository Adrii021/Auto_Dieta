import { z } from 'zod'
import { optionalNumber, requiredNumber } from '@/domain/form'
import { MAX_AMOUNT, toInputValue } from '@/domain/numbers'
import type { ExternalProduct } from '@/lib/openFoodFacts'
import type { Food } from './model'

const per100 = requiredNumber(0, 150, 'Como mucho 150 por cada 100')
const optionalPer100 = optionalNumber(0, 150, 'Como mucho 150 por cada 100')

export const foodFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Ponle un nombre').max(120, 'Como mucho 120 letras'),
    brand: z.string().trim().max(80, 'Como mucho 80 letras'),
    baseUnit: z.enum(['g', 'ml']),
    kcal: requiredNumber(0, 1000, 'Como mucho 1000 kcal por cada 100'),
    fat: per100,
    saturated: optionalPer100,
    carbs: per100,
    sugars: optionalPer100,
    fiber: optionalPer100,
    protein: per100,
    salt: optionalPer100,
    servingLabel: z.string().trim().max(40, 'Como mucho 40 letras'),
    servingAmount: optionalNumber(0.01, MAX_AMOUNT, 'Tiene que ser mayor que 0'),
  })
  .refine((form) => !form.servingLabel || form.servingAmount !== null, {
    path: ['servingAmount'],
    message: 'Pon cuánto pesa esa ración',
  })
  .transform((form) => ({
    name: form.name,
    brand: form.brand || null,
    base_unit: form.baseUnit,
    kcal_100: form.kcal,
    protein_100: form.protein,
    carbs_100: form.carbs,
    fat_100: form.fat,
    sugars_100: form.sugars,
    saturated_100: form.saturated,
    fiber_100: form.fiber,
    salt_100: form.salt,
    serving_label: form.servingAmount === null ? null : form.servingLabel || '1 ración',
    serving_amount: form.servingAmount,
  }))

export type FoodFormInput = z.input<typeof foodFormSchema>
export type FoodFormOutput = z.output<typeof foodFormSchema>

export const emptyFoodForm = (name = ''): FoodFormInput => ({
  name,
  brand: '',
  baseUnit: 'g',
  kcal: '',
  fat: '',
  saturated: '',
  carbs: '',
  sugars: '',
  fiber: '',
  protein: '',
  salt: '',
  servingLabel: '',
  servingAmount: '',
})

export const foodToForm = (food: Food): FoodFormInput => ({
  name: food.name,
  brand: food.brand ?? '',
  baseUnit: food.base_unit,
  kcal: toInputValue(food.kcal_100),
  fat: toInputValue(food.fat_100),
  saturated: toInputValue(food.saturated_100),
  carbs: toInputValue(food.carbs_100),
  sugars: toInputValue(food.sugars_100),
  fiber: toInputValue(food.fiber_100),
  protein: toInputValue(food.protein_100),
  salt: toInputValue(food.salt_100),
  servingLabel: food.serving_label ?? '',
  servingAmount: toInputValue(food.serving_amount),
})

export const productToForm = ({ name, brand, baseUnit, nutrients, servingAmount }: ExternalProduct): FoodFormInput => ({
  name,
  brand,
  baseUnit,
  kcal: toInputValue(nutrients.kcal),
  fat: toInputValue(nutrients.fat),
  saturated: toInputValue(nutrients.saturated),
  carbs: toInputValue(nutrients.carbs),
  sugars: toInputValue(nutrients.sugars),
  fiber: toInputValue(nutrients.fiber),
  protein: toInputValue(nutrients.protein),
  salt: toInputValue(nutrients.salt),
  servingLabel: servingAmount ? '1 ración' : '',
  servingAmount: toInputValue(servingAmount),
})
