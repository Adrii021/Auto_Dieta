import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Field, FormError, IconButton } from '@/ui'
import { activeMeals, useSaveMeals } from '../hooks'
import { MAX_MEAL_NAME, MAX_MEALS, move, newMeal, toRows, validateMeals, type Meal, type MealDraft } from '../mealsDraft'

interface MealsFormProps {
  /** Lo que se enseña al abrir: las comidas guardadas o las propuestas. */
  initial: MealDraft[]
  /** Lo que ya hay en la base, para archivar lo que se quite. */
  saved: readonly Meal[]
  submitLabel: string
  onSaved: () => void
}

export function MealsForm({ initial, saved, submitLabel, onSaved }: MealsFormProps) {
  const [meals, setMeals] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [added, setAdded] = useState<string | null>(null)
  const save = useSaveMeals()

  const change = (id: string, patch: Partial<MealDraft>) =>
    setMeals(meals.map((meal) => (meal.id === id ? { ...meal, ...patch } : meal)))

  const submit = () => {
    const found = validateMeals(meals)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    save.mutate(toRows(meals, activeMeals(saved)), { onSuccess: onSaved })
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="space-y-4"
    >
      <ol className="space-y-3">
        {meals.map((meal, index) => {
          const name = meal.name || `Comida ${index + 1}`
          return (
            <li key={meal.id} className="rounded-panel bg-surface p-3">
                <Field
                  className="[&_input]:bg-fill"
                  label={`Nombre de la comida ${index + 1}`}
                  hideLabel
                  placeholder="Nombre"
                  value={meal.name}
                  maxLength={MAX_MEAL_NAME}
                  autoFocus={meal.id === added}
                  error={errors[meal.id]}
                  onChange={(event) => change(meal.id, { name: event.target.value })}
                />
              <div className="mt-2 flex items-center text-muted">
                <Field
                  className="mr-auto w-36 [&_input]:bg-fill"
                  label={`Hora orientativa de ${name}`}
                  hideLabel
                  type="time"
                  value={meal.time}
                  onChange={(event) => change(meal.id, { time: event.target.value })}
                />
                <IconButton
                  icon={ArrowUp}
                  label={`Subir ${name}`}
                  disabled={index === 0}
                  onClick={() => setMeals(move(meals, index, -1))}
                />
                <IconButton
                  icon={ArrowDown}
                  label={`Bajar ${name}`}
                  disabled={index === meals.length - 1}
                  onClick={() => setMeals(move(meals, index, 1))}
                />
                <IconButton
                  icon={X}
                  label={`Quitar ${name}`}
                  disabled={meals.length === 1}
                  onClick={() => setMeals(meals.filter(({ id }) => id !== meal.id))}
                />
              </div>
            </li>
          )
        })}
      </ol>
      {meals.length < MAX_MEALS ? (
        <Button
          variant="secondary"
          block
          icon={Plus}
          onClick={() => {
            const meal = newMeal()
            setMeals([...meals, meal])
            setAdded(meal.id)
          }}
        >
          Añadir comida
        </Button>
      ) : (
        <p className="text-sm text-muted">Has llegado al máximo de {MAX_MEALS} comidas.</p>
      )}
      <p className="text-sm text-muted">La hora solo sirve para proponerte la comida que toca. Puedes dejarla vacía.</p>
      <FormError error={save.error} />
      <Button type="submit" block busy={save.isPending}>
        {submitLabel}
      </Button>
    </form>
  )
}
