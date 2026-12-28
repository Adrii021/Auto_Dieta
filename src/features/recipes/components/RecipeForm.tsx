import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, X } from 'lucide-react'
import { Suspense, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { parseDecimal, toInputValue } from '@/domain/numbers'
import { emptyFoodForm, FoodForm, foodsById, type Food } from '@/features/foods'
import { ScanFlow } from '@/features/scanner'
import { Button, Field, FormError, IconButton, Notice, NumberField, NutrientTable, Screen } from '@/ui'
import { useSaveRecipe } from '../hooks'
import { recipeServing, type Recipe } from '../model'
import { recipeSchema, type RecipeFormInput, type RecipeFormOutput } from '../schemas'
import { IngredientPicker } from './IngredientPicker'

type Layer = { kind: 'none' | 'picker' | 'scan' } | { kind: 'create'; name: string }

interface RecipeFormProps {
  recipe: Recipe | null
  foods: readonly Food[]
  onSaved: (id: string) => void
}

export function RecipeForm({ recipe, foods, onSaved }: RecipeFormProps) {
  const save = useSaveRecipe()
  const [layer, setLayer] = useState<Layer>({ kind: 'none' })
  const { register, control, handleSubmit, formState } = useForm<RecipeFormInput, unknown, RecipeFormOutput>({
    resolver: zodResolver(recipeSchema),
    defaultValues: {
      name: recipe?.name ?? '',
      servings: toInputValue(recipe?.servings ?? 1),
      items: recipe?.items.map(({ food_id, amount }) => ({ food_id, amount: toInputValue(amount) })) ?? [],
    },
  })
  const { errors } = formState
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const values = useWatch({ control })
  const map = foodsById(foods)

  const items = (values.items ?? []).map((item) => ({
    food_id: item.food_id ?? '',
    amount: parseDecimal(item.amount ?? '') ?? 0,
  }))
  const servings = parseDecimal(values.servings ?? '') || 1
  const live = recipeServing({ items, servings } as Pick<Recipe, 'items' | 'servings'>, map)

  const add = (food: Food) => {
    append({ food_id: food.id, amount: toInputValue(food.last_amount ?? food.serving_amount ?? 100) })
    setLayer({ kind: 'none' })
  }
  const close = () => setLayer({ kind: 'none' })
  const covered = layer.kind === 'scan' || layer.kind === 'create'

  const submit = handleSubmit((output) =>
    save.mutateAsync({ id: recipe?.id ?? null, recipe: output }).then(onSaved, () => undefined),
  )

  return (
    <>
      {/* Se oculta en vez de desmontarse: al escanear un ingrediente no se pierde lo escrito */}
      <div hidden={covered}>
        <Screen title={recipe ? 'Editar receta' : 'Receta nueva'} back="/recetas">
          <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
            <Field label="Nombre" autoComplete="off" error={errors.name?.message} {...register('name')} />
            <NumberField
              label="Raciones que salen"
              error={errors.servings?.message}
              {...register('servings')}
            />
            <section>
              <h2 className="mb-2 text-xl font-semibold">Ingredientes</h2>
              <ul className="space-y-2">
                {fields.map((field, index) => {
                  const food = map.get(field.food_id)
                  const name = food?.name ?? 'Alimento'
                  return (
                    <li key={field.id} className="flex items-start gap-1 rounded-panel bg-surface py-2 pl-4 pr-1">
                      <span className="line-clamp-2 min-w-0 flex-1 self-center break-words">{name}</span>
                      <NumberField
                        className="w-28 shrink-0 [&_input]:bg-fill"
                        label={`Cantidad de ${name}`}
                        hideLabel
                        suffix={food?.base_unit ?? 'g'}
                        error={errors.items?.[index]?.amount?.message}
                        {...register(`items.${index}.amount`)}
                      />
                      <IconButton icon={X} label={`Quitar ${name}`} className="text-muted" onClick={() => remove(index)} />
                    </li>
                  )
                })}
              </ul>
              <Button variant="secondary" block icon={Plus} className="mt-2" onClick={() => setLayer({ kind: 'picker' })}>
                Añadir ingrediente
              </Button>
            </section>
            {fields.length > 0 && (
              <div className="rounded-panel bg-surface p-4">
                <NutrientTable
                  incomplete={live.incomplete}
                  columns={[
                    { label: 'Por ración', nutrients: live.serving },
                    { label: 'Total', nutrients: live.total },
                  ]}
                />
              </div>
            )}
            {(errors.items?.root ?? errors.items)?.message && (
              <Notice tone="error">{(errors.items?.root ?? errors.items)?.message}</Notice>
            )}
            <FormError error={save.error} />
            <Button type="submit" block busy={save.isPending}>
              Guardar receta
            </Button>
          </form>
        </Screen>
      </div>
      {/* Fuera del formulario: los envíos de estos otros formularios subirían hasta él */}
      <IngredientPicker
        open={layer.kind === 'picker'}
        foods={foods}
        onClose={close}
        onPick={add}
        onScan={() => setLayer({ kind: 'scan' })}
        onCreate={(name) => setLayer({ kind: 'create', name })}
      />
      {layer.kind === 'scan' && (
        <Suspense>
          <ScanFlow onFood={add} onClose={close} submitLabel="Guardar y añadir" />
        </Suspense>
      )}
      {layer.kind === 'create' && (
        <Screen title="Alimento nuevo" onBack={close}>
          <FoodForm
            initial={emptyFoodForm(layer.name)}
            barcode={null}
            source="manual"
            submitLabel="Guardar y añadir"
            onSaved={add}
          />
        </Screen>
      )}
    </>
  )
}
