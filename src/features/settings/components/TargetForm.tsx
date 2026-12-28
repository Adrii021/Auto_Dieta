import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { toDayKey } from '@/domain/dates'
import { formatKcal, parseDecimal, toInputValue } from '@/domain/numbers'
import { caloriesLookOff, macroKcal } from '@/domain/nutrition'
import { Button, FormError, NumberField } from '@/ui'
import type { Target } from '../api'
import { useSaveTarget } from '../hooks'
import { targetSchema } from '../schemas'

const FIELDS = [
  { name: 'kcal', label: 'Calorías', suffix: 'kcal' },
  { name: 'protein', label: 'Proteínas', suffix: 'g' },
  { name: 'carbs', label: 'Carbohidratos', suffix: 'g' },
  { name: 'fat', label: 'Grasas', suffix: 'g' },
] as const

interface TargetFormProps {
  current: Target | null
  submitLabel: string
  onSaved: () => void
}

export function TargetForm({ current, submitLabel, onSaved }: TargetFormProps) {
  const save = useSaveTarget()
  const { register, control, handleSubmit, formState } = useForm({
    resolver: zodResolver(targetSchema),
    defaultValues: {
      kcal: toInputValue(current?.kcal),
      protein: toInputValue(current?.protein_g),
      carbs: toInputValue(current?.carbs_g),
      fat: toInputValue(current?.fat_g),
    },
  })
  const values = useWatch({ control })
  const [kcal, protein, carbs, fat] = [values.kcal, values.protein, values.carbs, values.fat].map((text) =>
    parseDecimal(text ?? ''),
  )
  const macros = { protein: protein ?? 0, carbs: carbs ?? 0, fat: fat ?? 0 }
  const fromMacros = macroKcal(macros)
  const differs = kcal != null && caloriesLookOff({ kcal, ...macros })

  const submit = handleSubmit((target) =>
    save
      .mutateAsync({
        effective_from: toDayKey(),
        kcal: target.kcal,
        protein_g: target.protein,
        carbs_g: target.carbs,
        fat_g: target.fat,
      })
      .then(onSaved, () => undefined),
  )

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
      {FIELDS.map(({ name, label, suffix }) => (
        <NumberField
          key={name}
          label={label}
          suffix={suffix}
          error={formState.errors[name]?.message}
          {...register(name)}
        />
      ))}
      <p aria-live="polite" className="min-h-10 text-sm text-muted">
        {fromMacros > 0 &&
          `Esos gramos suman ${formatKcal(fromMacros)} kcal. ${
            kcal == null ? '' : differs ? 'No cuadra con las calorías que has puesto, pero puedes seguir.' : 'Cuadra con tus calorías.'
          }`}
      </p>
      <FormError error={save.error} />
      <Button type="submit" block busy={save.isPending}>
        {submitLabel}
      </Button>
    </form>
  )
}
