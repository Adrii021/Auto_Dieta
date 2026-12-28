import { Plus, ScanBarcode } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { formatKcal } from '@/domain/numbers'
import { matches } from '@/domain/text'
import {
  activeFoods,
  byName,
  byRecent,
  FoodRowText,
  foodsById,
  RowText,
  rowClass,
  searchFoods,
  type Food,
} from '@/features/foods'
import { activeRecipes, recipeServing, type Recipe } from '@/features/recipes'
import type { Meal } from '@/features/settings'
import { amountLink, newFoodLink, scanLink } from '@/lib/links'
import { ButtonLink, Empty, Field, Segmented, SelectField } from '@/ui'

const TABS = [
  { value: 'recent', label: 'Recientes' },
  { value: 'favorites', label: 'Favoritos' },
  { value: 'recipes', label: 'Recetas' },
] as const
type Tab = (typeof TABS)[number]['value']

const EMPTY: Record<Tab, string> = {
  recent: 'Aún no tienes alimentos. Escanea un producto o crea uno con su etiqueta.',
  favorites: 'Marca alimentos con la estrella y los tendrás aquí.',
  recipes: 'Aún no tienes recetas. Créalas desde Alimentos.',
}
/** Más allá es más rápido escribir que desplazarse. */
const MAX_ROWS = 60

interface AddPanelProps {
  day: string | undefined
  meals: readonly Meal[]
  initialMeal: string
  foods: readonly Food[]
  recipes: readonly Recipe[]
}

export function AddPanel({ day, meals, initialMeal, foods, recipes }: AddPanelProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<Tab>('recent')
  const [meal, setMeal] = useState(initialMeal)
  const to = { day, meal }
  const searching = query.trim() !== ''

  const library = activeFoods(foods)
  const map = foodsById(foods)
  const shownFoods = searching
    ? searchFoods(byRecent(library), query)
    : tab === 'recent'
      ? byRecent(library)
      : tab === 'favorites'
        ? byName(library.filter((food) => food.is_favorite))
        : []
  const shownRecipes = byName(activeRecipes(recipes)).filter((recipe) =>
    searching ? matches(recipe.name, query) : tab === 'recipes',
  )
  // Cambia de panel sin apilar historial: "atrás" cierra en vez de volver a la lista
  const pick = (item: { food?: string; recipe?: string }) =>
    void navigate(amountLink(item, to), { replace: true, state: { overlay: true } })

  return (
    <div className="space-y-3">
      {meals.length > 1 && (
        <SelectField label="Comida" hideLabel value={meal} onChange={(event) => setMeal(event.target.value)}>
          {meals.map(({ id, name }) => (
            <option key={id} value={id}>
              Para {name}
            </option>
          ))}
        </SelectField>
      )}
      <Field
        label="Buscar en tu biblioteca"
        hideLabel
        type="search"
        placeholder="Buscar en tu biblioteca"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <ButtonLink variant="secondary" icon={ScanBarcode} to={scanLink(to)} replace>
          Escanear
        </ButtonLink>
        <ButtonLink variant="secondary" icon={Plus} to={newFoodLink(to, query.trim())} replace>
          Crear alimento
        </ButtonLink>
      </div>
      {!searching && <Segmented label="Mostrar" options={TABS} value={tab} onChange={setTab} />}

      {shownFoods.length + shownRecipes.length === 0 ? (
        <Empty title={searching ? `Nada coincide con “${query.trim()}”.` : EMPTY[tab]}>
          {!searching && tab === 'recipes' && (
            <Link to="/recetas/nueva" className="inline-flex min-h-11 items-center font-medium text-accent">
              Crear receta
            </Link>
          )}
        </Empty>
      ) : (
        <ul className="divide-y divide-track rounded-panel bg-surface">
          {shownRecipes.slice(0, MAX_ROWS).map((recipe) => (
            <li key={recipe.id}>
              <button type="button" className={rowClass} onClick={() => pick({ recipe: recipe.id })}>
                <RowText
                  title={recipe.name}
                  detail="Receta"
                  value={`${formatKcal(recipeServing(recipe, map).serving.kcal)} kcal/ración`}
                />
              </button>
            </li>
          ))}
          {shownFoods.slice(0, MAX_ROWS).map((food) => (
            <li key={food.id}>
              <button type="button" className={rowClass} onClick={() => pick({ food: food.id })}>
                <FoodRowText food={food} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
