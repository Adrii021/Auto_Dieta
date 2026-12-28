import { QueryView, Screen, showToast, useGoBack } from '@/ui'
import { activeMeals, useMeals } from '../hooks'
import { toDrafts } from '../mealsDraft'
import { MealsForm } from './MealsForm'

export function MealsPage() {
  const meals = useMeals()
  const goBack = useGoBack('/ajustes')
  return (
    <Screen title="Mis comidas" back="/ajustes">
      <p className="mb-4 text-muted">Si quitas una, los días pasados la conservan. Si le cambias el nombre, cambia en todos.</p>
      <QueryView query={meals}>
        {(saved) => (
          <MealsForm
            initial={toDrafts(activeMeals(saved))}
            saved={saved}
            submitLabel="Guardar"
            onSaved={() => {
              showToast('Comidas guardadas')
              goBack()
            }}
          />
        )}
      </QueryView>
    </Screen>
  )
}
