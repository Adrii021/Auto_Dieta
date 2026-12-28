import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from '@/lib/errors'
import { assertOnline } from '@/lib/queryClient'
import { showToast } from '@/ui'
import { fetchRecipes, saveRecipe, setArchived } from './api'
import type { Recipe } from './model'
import type { RecipeFormOutput } from './schemas'

const RECIPES = ['recipes']

export const useRecipes = () => useQuery({ queryKey: RECIPES, queryFn: fetchRecipes })

export function useSaveRecipe() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, recipe }: { id: string | null; recipe: RecipeFormOutput }) => {
      assertOnline()
      const saved = await saveRecipe(id, recipe)
      await client
        .fetchQuery({ queryKey: RECIPES, queryFn: fetchRecipes, staleTime: 0 })
        .catch(() => client.invalidateQueries({ queryKey: RECIPES }))
      return saved
    },
  })
}

export function useArchiveRecipe() {
  const client = useQueryClient()
  const patch = (id: string, archived_at: string | null) =>
    client.setQueryData<Recipe[]>(RECIPES, (recipes) =>
      recipes?.map((recipe) => (recipe.id === id ? { ...recipe, archived_at } : recipe)),
    )
  const { mutate } = useMutation({
    mutationFn: ({ id, at }: { id: string; at: string | null }) => setArchived(id, at),
    onMutate: async ({ id, at }) => {
      assertOnline()
      await client.cancelQueries({ queryKey: RECIPES })
      patch(id, at)
    },
    onError: (error, { id, at }) => {
      patch(id, at ? null : new Date().toISOString())
      showToast(errorMessage(error))
    },
    onSettled: () => client.invalidateQueries({ queryKey: RECIPES }),
  })
  return ({ id, name }: Recipe) => {
    mutate({ id, at: new Date().toISOString() })
    showToast(`${name} eliminada`, { label: 'Deshacer', run: () => mutate({ id, at: null }) })
  }
}
