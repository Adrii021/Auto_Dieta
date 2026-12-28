import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { assertOnline } from '@/lib/queryClient'
import { fetchMeals, fetchTargets, saveMeals, saveTarget } from './api'
import type { Meal } from './mealsDraft'

const TARGETS = ['targets']
const MEALS = ['meals']

export const useTargets = () => useQuery({ queryKey: TARGETS, queryFn: fetchTargets })
export const useMeals = () => useQuery({ queryKey: MEALS, queryFn: fetchMeals })

export const activeMeals = (meals: readonly Meal[]): Meal[] => meals.filter((meal) => !meal.archived_at)

function useSaveAndReload<T>(queryKey: string[], save: (input: T) => Promise<void>, reload: () => Promise<unknown>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: T) => {
      assertOnline()
      await save(input)
      // Ya está guardado: si falla la recarga, se refresca más tarde en vez de dar error
      await client.fetchQuery({ queryKey, queryFn: reload, staleTime: 0 }).catch(() => client.invalidateQueries({ queryKey }))
    },
  })
}

export const useSaveTarget = () => useSaveAndReload(TARGETS, saveTarget, fetchTargets)
export const useSaveMeals = () => useSaveAndReload(MEALS, saveMeals, fetchMeals)
