import { Trash2 } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import type { DayKey } from '@/domain/dates'
import { suggestMeal } from '@/domain/meals'
import { scale, times, type Macros } from '@/domain/nutrition'
import { foodNutrients, foodsById, useFoods, type Food } from '@/features/foods'
import { recipeServing, useRecipes, type Recipe } from '@/features/recipes'
import { activeMeals, type Meal } from '@/features/settings'
import { readDestination, todayLink } from '@/lib/links'
import { Button, Empty, QueryView, Sheet } from '@/ui'
import { dayTotals, entryFromFood, entryFromRecipe, entryNutrients, rescaleEntry, unitLabel, type Entry } from '../entries'
import { useChangeDiary } from '../hooks'
import { AddPanel } from './AddPanel'
import { AmountForm } from './AmountForm'

interface DiaryPanelsProps {
  day: DayKey
  entries: readonly Entry[]
  meals: readonly Meal[]
  target: Macros | null
}

/** Los paneles viven en la URL: "atrás" los cierra y el escáner puede abrir directamente la cantidad. */
export function DiaryPanels(props: DiaryPanelsProps) {
  const [search] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const foods = useFoods()
  const recipes = useRecipes()
  const panel = search.get('panel')

  const { day } = readDestination(search)
  const close = () => {
    const opened = (location.state as { overlay?: boolean } | null)?.overlay
    void (opened ? navigate(-1) : navigate(todayLink({ day }), { replace: true }))
  }

  return (
    <Sheet
      open={panel === 'anadir' || panel === 'cantidad'}
      onClose={close}
      title={panel === 'anadir' ? 'Añadir' : search.has('entrada') ? 'Editar' : 'Cantidad'}
    >
      <QueryView query={foods}>
        {(allFoods) => (
          <QueryView query={recipes}>
            {(allRecipes) => (
              <PanelContent {...props} key={search.toString()} foods={allFoods} recipes={allRecipes} close={close} />
            )}
          </QueryView>
        )}
      </QueryView>
    </Sheet>
  )
}

interface PanelContentProps extends DiaryPanelsProps {
  foods: readonly Food[]
  recipes: readonly Recipe[]
  close: () => void
}

function PanelContent({ day, entries, meals, target, foods, recipes, close }: PanelContentProps) {
  const [search] = useSearchParams()
  const diary = useChangeDiary()
  const map = foodsById(foods)
  const available = activeMeals(meals)
  const { day: linkDay, meal: linkMeal } = readDestination(search)
  const initialMeal = available.find(({ id }) => id === linkMeal)?.id ?? suggestMeal(available)?.id ?? ''

  if (search.get('panel') === 'anadir') {
    return <AddPanel day={linkDay} meals={available} initialMeal={initialMeal} foods={foods} recipes={recipes} />
  }

  const entry = entries.find(({ id }) => id === search.get('entrada'))
  if (entry) {
    const current = meals.find(({ id }) => id === entry.meal_id)
    return (
      <AmountForm
        name={entry.name}
        unit={unitLabel(entry.unit)}
        initialAmount={entry.amount}
        // Una comida archivada solo se ofrece si la entrada ya estaba en ella
        meals={current?.archived_at ? [current, ...available] : available}
        initialMeal={entry.meal_id}
        serving={entry.food_id ? servingOf(map.get(entry.food_id)) : undefined}
        nutrientsFor={(amount) => entryNutrients(rescaleEntry(entry, amount, map, recipes))}
        consumed={dayTotals(entries.filter(({ id }) => id !== entry.id)).total}
        target={target}
        submitLabel={() => 'Guardar'}
        onSubmit={(amount, meal_id) => {
          diary.save(day, [{ ...rescaleEntry(entry, amount, map, recipes), meal_id }])
          close()
        }}
        extra={
          <Button
            variant="plain"
            block
            icon={Trash2}
            className="text-danger"
            onClick={() => {
              diary.remove(day, [entry], `${entry.name} eliminado`)
              close()
            }}
          >
            Eliminar
          </Button>
        }
      />
    )
  }

  const consumed = dayTotals(entries).total
  const addTo = (meal: Meal) => `Añadir a ${meal.name}`
  const common = { meals: available, initialMeal, consumed, target, submitLabel: addTo }

  const food = activeById(foods, search.get('alimento'))
  if (food) {
    return (
      <AmountForm
        {...common}
        name={food.name}
        detail={food.brand ?? undefined}
        unit={food.base_unit}
        initialAmount={food.last_amount ?? food.serving_amount ?? 100}
        serving={servingOf(food)}
        nutrientsFor={(amount) => scale(foodNutrients(food), amount)}
        onSubmit={(amount, meal_id) => {
          diary.save(day, [entryFromFood(food, amount, { entry_date: day, meal_id })])
          close()
        }}
      />
    )
  }

  const recipe = activeById(recipes, search.get('receta'))
  if (recipe) {
    const { serving } = recipeServing(recipe, map)
    return (
      <AmountForm
        {...common}
        name={recipe.name}
        detail="Receta"
        unit="raciones"
        initialAmount={1}
        nutrientsFor={(amount) => times(serving, amount)}
        onSubmit={(amount, meal_id) => {
          diary.save(day, [entryFromRecipe(recipe, map, amount, { entry_date: day, meal_id })])
          close()
        }}
      />
    )
  }
  return <Empty title="Esto ya no está en tu biblioteca o en el diario." />
}

const activeById = <T extends { id: string; archived_at: string | null }>(items: readonly T[], id: string | null) =>
  items.find((item) => item.id === id && !item.archived_at)

const servingOf = (food: Food | undefined) =>
  food?.serving_amount ? { label: food.serving_label ?? '1 ración', amount: food.serving_amount } : undefined
