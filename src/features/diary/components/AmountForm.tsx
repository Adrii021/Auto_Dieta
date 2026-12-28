import { useState, type ReactNode } from 'react'
import { formatGrams, formatKcal, parseAmount, toInputValue } from '@/domain/numbers'
import { remaining, type Macros, type Nutrients } from '@/domain/nutrition'
import type { Meal } from '@/features/settings'
import { OfflineError } from '@/lib/errors'
import { useOnline } from '@/lib/queryClient'
import { Button, FormError, NumberField, SelectField } from '@/ui'

const MACROS = [
  { key: 'protein', label: 'Proteínas', color: 'bg-protein' },
  { key: 'carbs', label: 'Carbos', color: 'bg-carbs' },
  { key: 'fat', label: 'Grasas', color: 'bg-fat' },
] as const

interface AmountFormProps {
  name: string
  detail?: string | undefined
  /** g, ml o raciones. */
  unit: string
  initialAmount: number
  serving?: { label: string; amount: number } | undefined
  meals: readonly Meal[]
  initialMeal: string
  nutrientsFor: (amount: number) => Nutrients
  /** Lo que llevas ese día sin contar esta entrada, y el objetivo si lo hay. */
  consumed: Macros
  target: Macros | null
  submitLabel: (meal: Meal) => string
  onSubmit: (amount: number, mealId: string) => void
  extra?: ReactNode
}

export function AmountForm(props: AmountFormProps) {
  const { name, detail, unit, serving, meals, nutrientsFor, consumed, target, onSubmit } = props
  const [text, setText] = useState(() => toInputValue(props.initialAmount))
  const [mealId, setMealId] = useState(props.initialMeal)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const online = useOnline()

  const nutrients = nutrientsFor(parseAmount(text) ?? 0)
  const left = target && remaining(target.kcal, consumed.kcal + nutrients.kcal)
  const meal = meals.find(({ id }) => id === mealId) ?? meals[0]

  const submit = () => {
    const amount = parseAmount(text)
    if (amount === null) return setError('Escribe una cantidad mayor que 0')
    // Se avisa sin cerrar el panel, para no perder lo escrito
    if (!online) return setOffline(true)
    if (meal) onSubmit(amount, meal.id)
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div>
        <p className="line-clamp-2 break-words">{name}</p>
        {detail && <p className="truncate text-sm text-muted">{detail}</p>}
      </div>

      <div className="flex items-start gap-3">
        <NumberField
          className="min-w-0 flex-1 [&_input]:min-h-14 [&_input]:text-[22px] [&_input]:font-semibold"
          label="Cantidad"
          hideLabel
          suffix={unit}
          autoFocus
          enterKeyHint="done"
          value={text}
          error={error}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setText(event.target.value)
            setError('')
          }}
        />
        {serving && (
          <Button
            variant="secondary"
            className="min-h-14 max-w-[50%] text-sm"
            onClick={() => {
              setText(toInputValue(serving.amount))
              setError('')
            }}
          >
            {serving.label}, {toInputValue(serving.amount)} {unit}
          </Button>
        )}
      </div>

      <div className="rounded-panel bg-surface p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p>
            <span className="text-[28px] font-semibold">{formatKcal(nutrients.kcal)}</span> kcal
          </p>
          {left !== null && (
            <p className="text-muted">
              {left < 0 ? `Quedarías ${formatKcal(-left)} kcal por encima` : `Te quedarían ${formatKcal(left)} kcal`}
            </p>
          )}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {MACROS.map(({ key, label, color }) => (
            <div key={key} className="min-w-0">
              <dt className="flex items-center gap-1.5 text-sm text-muted">
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${color}`} />
                {label}
              </dt>
              <dd className="font-medium">{formatGrams(nutrients[key], 'detail')} g</dd>
            </div>
          ))}
        </dl>
      </div>

      {meals.length > 1 && (
        <SelectField label="Comida" value={meal?.id} onChange={(event) => setMealId(event.target.value)}>
          {meals.map(({ id, name: mealName }) => (
            <option key={id} value={id}>
              {mealName}
            </option>
          ))}
        </SelectField>
      )}
      {offline && !online && <FormError error={new OfflineError()} />}
      <div className="sticky bottom-0 -mx-4 space-y-1 bg-bg px-4 pt-1">
        <Button type="submit" block>
          <span className="truncate">{meal && props.submitLabel(meal)}</span>
        </Button>
        {props.extra}
      </div>
    </form>
  )
}
