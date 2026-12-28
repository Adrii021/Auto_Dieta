import { Pencil, Star, Trash2 } from 'lucide-react'
import { useParams } from 'react-router'
import { formatAmount } from '@/domain/numbers'
import { amountLink } from '@/lib/links'
import { Button, ButtonLink, Empty, IconButton, NutrientTable, QueryView, Screen, useGoBack } from '@/ui'
import { useArchiveFood, useFoodFlags, useFoods } from '../hooks'
import { foodNutrients, type Food } from '../model'

function Details({ food }: { food: Food }) {
  const archive = useArchiveFood()
  const goBack = useGoBack('/alimentos')
  return (
    <div className="space-y-6">
      <div>
        <p className="break-words text-xl font-semibold">{food.name}</p>
        {food.brand && <p className="text-muted">{food.brand}</p>}
      </div>
      <ButtonLink to={amountLink({ food: food.id }, {})} block>
        Añadir al diario
      </ButtonLink>
      <div className="rounded-panel bg-surface p-4">
        <NutrientTable columns={[{ label: `Por 100 ${food.base_unit}`, nutrients: foodNutrients(food) }]} />
      </div>
      <div className="space-y-1 text-sm text-muted">
        {food.serving_amount && (
          <p>
            Ración: {food.serving_label}, {formatAmount(food.serving_amount)} {food.base_unit}
          </p>
        )}
        {food.barcode && <p>Código de barras: {food.barcode}</p>}
        {food.source === 'open_food_facts' && (
          <p>
            <a
              href={`https://es.openfoodfacts.org/producto/${food.barcode ?? ''}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center text-accent underline"
            >
              Datos de Open Food Facts
            </a>
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <ButtonLink to={`/alimentos/${food.id}/editar`} variant="secondary" icon={Pencil}>
          Editar
        </ButtonLink>
        <Button
          variant="danger"
          icon={Trash2}
          onClick={() => {
            archive(food)
            goBack()
          }}
        >
          Eliminar
        </Button>
      </div>
    </div>
  )
}

export function FoodPage() {
  const { id } = useParams()
  const foods = useFoods()
  const flags = useFoodFlags()
  const food = foods.data?.find((item) => item.id === id && !item.archived_at)
  return (
    <Screen
      title="Alimento"
      back="/alimentos"
      actions={
        food && (
          <IconButton
            icon={Star}
            label="Favorito"
            aria-pressed={food.is_favorite}
            onClick={() => flags.mutate({ food, flags: { is_favorite: !food.is_favorite } })}
            iconClassName={food.is_favorite ? 'fill-accent text-accent' : 'text-muted'}
          />
        )
      }
    >
      <QueryView query={foods}>
        {() => (food ? <Details food={food} /> : <Empty title="Este alimento ya no está en tu biblioteca." />)}
      </QueryView>
    </Screen>
  )
}
