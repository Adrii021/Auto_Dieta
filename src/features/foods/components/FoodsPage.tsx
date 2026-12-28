import { Plus, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ButtonLink, cx, Empty, Field, IconButton, LibraryTabs, QueryView, Screen } from '@/ui'
import { useFoods } from '../hooks'
import { activeFoods, byName, searchFoods } from '../model'
import { FoodRowText, rowClass } from './FoodRow'

export function FoodsPage() {
  const foods = useFoods()
  const [query, setQuery] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  return (
    <Screen
      title="Alimentos"
      tabs
      actions={
        <ButtonLink to="/alimentos/nuevo" variant="plain" icon={Plus} className="-mr-3">
          Crear
        </ButtonLink>
      }
    >
      <LibraryTabs />
      <QueryView query={foods}>
        {(all) => {
          const library = byName(activeFoods(all))
          if (library.length === 0) {
            return (
              <Empty title="Aún no tienes alimentos. Escanea un producto o crea uno con su etiqueta.">
                <ButtonLink to="/escanear">Escanear</ButtonLink>
              </Empty>
            )
          }
          const results = searchFoods(library, query).filter((food) => !onlyFavorites || food.is_favorite)
          return (
            <>
              <div className="my-3 flex gap-1">
                <Field
                  className="flex-1"
                  label="Buscar en tus alimentos"
                  hideLabel
                  type="search"
                  placeholder="Buscar en tus alimentos"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <IconButton
                  icon={Star}
                  label="Solo favoritos"
                  aria-pressed={onlyFavorites}
                  onClick={() => setOnlyFavorites(!onlyFavorites)}
                  className="size-12"
                  iconClassName={cx(onlyFavorites ? 'fill-accent text-accent' : 'text-muted')}
                />
              </div>
              {results.length === 0 ? (
                <Empty title={query ? `Nada coincide con “${query}”.` : 'Aún no has marcado favoritos.'} />
              ) : (
                <ul className="divide-y divide-track rounded-panel bg-surface">
                  {results.map((food) => (
                    <li key={food.id}>
                      <Link to={`/alimentos/${food.id}`} className={rowClass}>
                        <FoodRowText food={food} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )
        }}
      </QueryView>
    </Screen>
  )
}
