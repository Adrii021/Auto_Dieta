import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { isVariableWeight } from '@/domain/barcode'
import { parseDecimal } from '@/domain/numbers'
import { caloriesLookOff } from '@/domain/nutrition'
import type { FoodSource } from '@/lib/database.types'
import { Button, Field, FormError, Notice, NumberField, Segmented } from '@/ui'
import { useSaveFood } from '../hooks'
import type { Food } from '../model'
import { foodFormSchema, type FoodFormInput, type FoodFormOutput } from '../schemas'

/** Orden de la etiqueta española. */
const NUTRIENTS = [
  { name: 'kcal', label: 'Energía', suffix: 'kcal', required: true },
  { name: 'fat', label: 'Grasas', suffix: 'g', required: true },
  { name: 'saturated', label: 'De las cuales saturadas', suffix: 'g', sub: true },
  { name: 'carbs', label: 'Hidratos de carbono', suffix: 'g', required: true },
  { name: 'sugars', label: 'De los cuales azúcares', suffix: 'g', sub: true },
  { name: 'fiber', label: 'Fibra', suffix: 'g' },
  { name: 'protein', label: 'Proteínas', suffix: 'g', required: true },
  { name: 'salt', label: 'Sal', suffix: 'g' },
] as const

const UNITS = [
  { value: 'g', label: 'Por 100 g' },
  { value: 'ml', label: 'Por 100 ml' },
] as const

interface FoodFormProps {
  /** Si se edita uno que ya existe. */
  id?: string | undefined
  initial: FoodFormInput
  barcode: string | null
  source: FoodSource
  notice?: ReactNode
  submitLabel: string
  onSaved: (food: Food) => void
}

export function FoodForm({ id, initial, barcode, source, notice, submitLabel, onSaved }: FoodFormProps) {
  const save = useSaveFood()
  const [foodId] = useState(() => id ?? crypto.randomUUID())
  const variable = !id && barcode !== null && isVariableWeight(barcode)
  const [withoutCode, setWithoutCode] = useState(variable)
  const { register, control, handleSubmit, setValue, formState } = useForm<FoodFormInput, unknown, FoodFormOutput>({
    resolver: zodResolver(foodFormSchema),
    defaultValues: initial,
  })
  const { errors } = formState
  const values = useWatch({ control })
  const unit = values.baseUnit ?? 'g'
  const [kcal, protein, carbs, fat] = [values.kcal, values.protein, values.carbs, values.fat].map((text) =>
    parseDecimal(text ?? ''),
  )
  const suspicious =
    kcal != null && protein != null && carbs != null && fat != null && caloriesLookOff({ kcal, protein, carbs, fat })

  const submit = handleSubmit((food) =>
    save
      .mutateAsync({ ...food, id: foodId, barcode: withoutCode ? null : barcode, source })
      .then(onSaved, () => undefined),
  )

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
      {notice && <Notice>{notice}</Notice>}
      {variable && (
        <Notice>
          <p>
            Este código parece de peso variable, como el de la carne o la fruta que pesa la tienda. Puede cambiar en cada
            compra.
          </p>
          <label className="-mb-2 flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={withoutCode}
              onChange={(event) => setWithoutCode(event.target.checked)}
            />
            Guardar sin código (recomendado)
          </label>
        </Notice>
      )}
      <Field label="Nombre" autoComplete="off" error={errors.name?.message} {...register('name')} />
      <Field label="Marca (opcional)" autoComplete="off" error={errors.brand?.message} {...register('brand')} />

      <fieldset className="space-y-4">
        <legend className="mb-2 text-xl font-semibold">Valores de la etiqueta</legend>
        <Segmented
          label="Los valores son"
          options={UNITS}
          value={unit}
          onChange={(value) => setValue('baseUnit', value, { shouldDirty: true })}
        />
        <div className="space-y-2">
          {NUTRIENTS.map((nutrient) => (
            <NumberField
              key={nutrient.name}
              label={nutrient.label}
              suffix={nutrient.suffix}
              placeholder={'required' in nutrient ? undefined : 'Opcional'}
              aria-required={'required' in nutrient}
              inline
              className={'sub' in nutrient ? 'pl-4 text-muted' : undefined}
              error={errors[nutrient.name]?.message}
              {...register(nutrient.name)}
            />
          ))}
        </div>
        {suspicious && <Notice>Revisa los datos, las calorías no cuadran con los macros.</Notice>}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-xl font-semibold">Ración (opcional)</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Nombre"
            aria-label="Nombre de la ración"
            placeholder="1 envase"
            autoComplete="off"
            error={errors.servingLabel?.message}
            {...register('servingLabel')}
          />
          <NumberField
            label="Cantidad"
            aria-label="Cantidad de la ración"
            suffix={unit}
            error={errors.servingAmount?.message}
            {...register('servingAmount')}
          />
        </div>
      </fieldset>

      {barcode && !withoutCode && <p className="text-sm text-muted">Código de barras: {barcode}</p>}
      <FormError error={save.error} />
      <Button type="submit" block busy={save.isPending}>
        {submitLabel}
      </Button>
    </form>
  )
}
