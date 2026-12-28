import type { ReactNode } from 'react'
import { formatAmount, formatKcal } from '@/domain/numbers'
import type { Food } from '../model'

export const rowClass = 'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left'

export function RowText({ title, detail, value }: { title: string; detail: string; value?: ReactNode }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words">{title}</span>
        <span className="block truncate text-sm text-muted">{detail}</span>
      </span>
      {value && <span className="shrink-0 text-sm text-muted">{value}</span>}
    </>
  )
}

export function FoodRowText({ food }: { food: Food }) {
  const detail = [food.brand, food.last_amount && `última vez ${formatAmount(food.last_amount)} ${food.base_unit}`]
  return (
    <RowText
      title={food.name}
      detail={detail.filter(Boolean).join(' · ') || 'Sin marca'}
      value={`${formatKcal(food.kcal_100)} kcal/100 ${food.base_unit}`}
    />
  )
}
