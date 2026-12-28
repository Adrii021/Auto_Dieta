import { Pencil, Trash2 } from 'lucide-react'
import { useParams } from 'react-router'
import { formatAmount } from '@/domain/numbers'
import { foodsById, useFoods, type Food } from '@/features/foods'
import { amountLink } from '@/lib/links'
import { Button, ButtonLink, Empty, NutrientTable, QueryView, Screen, useGoBack } from '@/ui'
import { useArchiveRecipe, useRecipes } from '../hooks'
import { recipeServing, type Recipe } from '../model'

function Details({ recipe, foods }: { recipe: Recipe; foods: ReadonlyMap<string, Food> }) {
  const archive = useArchiveRecipe()
  const goBack = useGoBack('/recetas')
  const { serving, total, incomplete } = recipeServing(recipe, foods)
  return (
    <div className="space-y-6">
      <p className="break-words text-xl font-semibold">{recipe.name}</p>
      <ButtonLink to={amountLink({ recipe: recipe.id }, {})} block>
        Añadir al diario
      </ButtonLink>
      <div className="rounded-panel bg-surface p-4">
        <NutrientTable
          incomplete={incomplete}
          columns={[
            { label: 'Por ración', nutrients: serving },
            { label: `Total (${formatAmount(recipe.servings)})`, nutrients: total },
          ]}
        />
      </div>
      <section>
        <h2 className="mb-2 text-sm text-muted">Ingredientes</h2>
        <ul className="divide-y divide-track rounded-panel bg-surface px-4">
          {recipe.items.map((item) => {
            const food = foods.get(item.food_id)
            return (
              <li key={item.id} className="flex min-h-12 items-center justify-between gap-3 py-2">
                <span className="min-w-0 break-words">{food?.name ?? 'Alimento'}</span>
                <span className="shrink-0 text-muted">
                  {formatAmount(item.amount)} {food?.base_unit ?? 'g'}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
      <div className="grid grid-cols-2 gap-3">
        <ButtonLink to={`/recetas/${recipe.id}/editar`} variant="secondary" icon={Pencil}>
          Editar
        </ButtonLink>
        <Button
          variant="danger"
          icon={Trash2}
          onClick={() => {
            archive(recipe)
            goBack()
          }}
        >
          Eliminar
        </Button>
      </div>
    </div>
  )
}

export function RecipePage() {
  const { id } = useParams()
  const recipes = useRecipes()
  const foods = useFoods()
  return (
    <Screen title="Receta" back="/recetas">
      <QueryView query={foods}>
        {(allFoods) => (
          <QueryView query={recipes}>
            {(all) => {
              const recipe = all.find((item) => item.id === id && !item.archived_at)
              return recipe ? (
                <Details recipe={recipe} foods={foodsById(allFoods)} />
              ) : (
                <Empty title="Esta receta ya no está en tu biblioteca." />
              )
            }}
          </QueryView>
        )}
      </QueryView>
    </Screen>
  )
}
