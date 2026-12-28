import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatAmount, formatKcal } from '@/domain/numbers'
import { matches } from '@/domain/text'
import { byName, foodsById, RowText, rowClass, useFoods } from '@/features/foods'
import { ButtonLink, Empty, Field, LibraryTabs, QueryView, Screen } from '@/ui'
import { useRecipes } from '../hooks'
import { activeRecipes, recipeServing } from '../model'

export function RecipesPage() {
  const recipes = useRecipes()
  const foods = useFoods()
  const [query, setQuery] = useState('')
  return (
    <Screen
      title="Recetas"
      tabs
      actions={
        <ButtonLink to="/recetas/nueva" variant="plain" icon={Plus} className="-mr-3">
          Crear
        </ButtonLink>
      }
    >
      <LibraryTabs />
      <QueryView query={foods}>
        {(allFoods) => (
          <QueryView query={recipes}>
            {(allRecipes) => {
              const library = byName(activeRecipes(allRecipes))
              if (library.length === 0) {
                return (
                  <Empty title="Aún no tienes recetas. Junta alimentos de tu biblioteca y apúntalos por raciones.">
                    <ButtonLink to="/recetas/nueva">Crear receta</ButtonLink>
                  </Empty>
                )
              }
              const map = foodsById(allFoods)
              const results = library.filter((recipe) => matches(recipe.name, query))
              return (
                <>
                  <Field
                    className="my-3"
                    label="Buscar en tus recetas"
                    hideLabel
                    type="search"
                    placeholder="Buscar en tus recetas"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  {results.length === 0 ? (
                    <Empty title={`Nada coincide con “${query}”.`} />
                  ) : (
                    <ul className="divide-y divide-track rounded-panel bg-surface">
                      {results.map((recipe) => (
                        <li key={recipe.id}>
                          <Link to={`/recetas/${recipe.id}`} className={rowClass}>
                            <RowText
                              title={recipe.name}
                              detail={`${formatAmount(recipe.servings)} ${recipe.servings === 1 ? 'ración' : 'raciones'}`}
                              value={`${formatKcal(recipeServing(recipe, map).serving.kcal)} kcal/ración`}
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )
            }}
          </QueryView>
        )}
      </QueryView>
    </Screen>
  )
}
