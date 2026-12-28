import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { errorMessage } from '@/lib/errors'
import { assertOnline } from '@/lib/queryClient'
import { showToast } from '@/ui'
import { fetchFoods, saveFood, updateFlags, type FoodFlags, type FoodInput } from './api'
import type { Food } from './model'

const FOODS = ['foods']

export const useFoods = () => useQuery({ queryKey: FOODS, queryFn: fetchFoods })

function patch(client: QueryClient, id: string, change: Partial<Food>) {
  client.setQueryData<Food[]>(FOODS, (foods) => foods?.map((food) => (food.id === id ? { ...food, ...change } : food)))
}

export function useSaveFood() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (food: FoodInput) => {
      assertOnline()
      return saveFood(food)
    },
    onSuccess: async (saved) => {
      // Una carga en curso podría llegar después y pisar el alimento recién guardado
      await client.cancelQueries({ queryKey: FOODS })
      client.setQueryData<Food[]>(FOODS, (foods) => foods && [...foods.filter(({ id }) => id !== saved.id), saved])
    },
  })
}

/** Favorito y archivado: se ven al instante y se revierten si falla. */
export function useFoodFlags() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ food, flags }: { food: Food; flags: FoodFlags }) => updateFlags(food.id, flags),
    onMutate: async ({ food, flags }) => {
      assertOnline()
      await client.cancelQueries({ queryKey: FOODS })
      patch(client, food.id, flags)
    },
    onError: (error, { food }) => {
      patch(client, food.id, { is_favorite: food.is_favorite, archived_at: food.archived_at })
      showToast(errorMessage(error))
    },
    onSettled: () => client.invalidateQueries({ queryKey: FOODS }),
  })
}

export function useArchiveFood() {
  const { mutate } = useFoodFlags()
  return (food: Food) => {
    const archived = { ...food, archived_at: new Date().toISOString() }
    mutate({ food, flags: { archived_at: archived.archived_at } })
    showToast(`${food.name} eliminado`, {
      label: 'Deshacer',
      run: () => mutate({ food: archived, flags: { archived_at: null } }),
    })
  }
}

/** Lo que hace el trigger de la base al apuntar un alimento, para no volver a pedir toda la biblioteca. */
export function rememberUse(client: QueryClient, uses: readonly { food_id: string | null; amount: number }[]) {
  const amounts = new Map(uses.map((use) => [use.food_id, use.amount]))
  client.setQueryData<Food[]>(FOODS, (foods) =>
    foods?.map((food) => {
      const amount = amounts.get(food.id)
      return amount === undefined
        ? food
        : { ...food, last_amount: amount, last_used_at: new Date().toISOString(), use_count: food.use_count + 1 }
    }),
  )
}
