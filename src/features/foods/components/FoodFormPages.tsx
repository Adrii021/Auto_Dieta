import { useNavigate, useParams, useSearchParams } from 'react-router'
import { amountLink, readDestination } from '@/lib/links'
import { Empty, QueryView, Screen, showToast, useGoBack } from '@/ui'
import { useFoods } from '../hooks'
import { emptyFoodForm, foodToForm } from '../schemas'
import { FoodForm } from './FoodForm'

export function NewFoodPage() {
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const use = search.has('usar')
  return (
    <Screen title="Alimento nuevo" back="/alimentos">
      <FoodForm
        initial={emptyFoodForm(search.get('nombre') ?? '')}
        barcode={null}
        source="manual"
        submitLabel={use ? 'Guardar y poner cantidad' : 'Guardar'}
        onSaved={(food) => {
          const next = use ? amountLink({ food: food.id }, readDestination(search)) : `/alimentos/${food.id}`
          void navigate(next, { replace: true })
        }}
      />
    </Screen>
  )
}

export function EditFoodPage() {
  const { id } = useParams()
  const foods = useFoods()
  const goBack = useGoBack('/alimentos')
  return (
    <Screen title="Editar alimento" back="/alimentos">
      <p className="mb-4 text-muted">Lo que ya has apuntado en el diario no cambia.</p>
      <QueryView query={foods}>
        {(all) => {
          const food = all.find((item) => item.id === id && !item.archived_at)
          if (!food) return <Empty title="Este alimento ya no está en tu biblioteca." />
          return (
            <FoodForm
              id={food.id}
              initial={foodToForm(food)}
              barcode={food.barcode}
              source={food.source}
              submitLabel="Guardar"
              onSaved={() => {
                showToast('Alimento guardado')
                goBack()
              }}
            />
          )
        }}
      </QueryView>
    </Screen>
  )
}
