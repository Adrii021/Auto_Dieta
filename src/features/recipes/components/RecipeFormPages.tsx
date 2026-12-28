import { useNavigate, useParams } from 'react-router'
import { useFoods } from '@/features/foods'
import { Empty, QueryView, Screen, showToast, useGoBack } from '@/ui'
import { useRecipes } from '../hooks'
import { RecipeForm } from './RecipeForm'

export function NewRecipePage() {
  const foods = useFoods()
  const navigate = useNavigate()
  const form = (
    <RecipeForm
      recipe={null}
      foods={foods.data ?? []}
      onSaved={(id) => void navigate(`/recetas/${id}`, { replace: true })}
    />
  )
  if (foods.data) return form
  return (
    <Screen title="Receta nueva" back="/recetas">
      <QueryView query={foods}>{() => null}</QueryView>
    </Screen>
  )
}

export function EditRecipePage() {
  const { id } = useParams()
  const foods = useFoods()
  const recipes = useRecipes()
  const goBack = useGoBack('/recetas')
  const recipe = recipes.data?.find((item) => item.id === id && !item.archived_at)
  if (foods.data && recipe) {
    return (
      <RecipeForm
        recipe={recipe}
        foods={foods.data}
        onSaved={() => {
          showToast('Receta guardada')
          goBack()
        }}
      />
    )
  }
  return (
    <Screen title="Editar receta" back="/recetas">
      <QueryView query={foods}>
        {() => (
          <QueryView query={recipes}>{() => <Empty title="Esta receta ya no está en tu biblioteca." />}</QueryView>
        )}
      </QueryView>
    </Screen>
  )
}
