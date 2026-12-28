import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays, type DayKey } from '@/domain/dates'
import { rememberUse } from '@/features/foods'
import { errorMessage } from '@/lib/errors'
import { assertOnline } from '@/lib/queryClient'
import { showToast } from '@/ui'
import { applyRemotely, fetchDay } from './api'
import { applyChange, type DiaryChange, type Entry } from './entries'

const DIARY = 'diary'
const dayKey = (day: DayKey) => [DIARY, day]

export const useDay = (day: DayKey) => useQuery({ queryKey: dayKey(day), queryFn: () => fetchDay(day) })
export const useDayBefore = (day: DayKey) => useDay(addDays(day, -1))

interface Variables {
  day: DayKey
  change: DiaryChange
}

/** Añadir, editar y eliminar: se ve al instante y se deshace si falla el servidor. */
export function useChangeDiary() {
  const client = useQueryClient()
  const mutation = useMutation({
    mutationKey: [DIARY],
    // En orden: un "deshacer" nunca adelanta al borrado que deshace
    scope: { id: DIARY },
    mutationFn: ({ change }: Variables) => applyRemotely(change),
    onMutate: async ({ day, change }) => {
      assertOnline()
      await client.cancelQueries({ queryKey: dayKey(day) })
      const ids = new Set(change.rows.map(({ id }) => id))
      const before = client.getQueryData<Entry[]>(dayKey(day)) ?? []
      client.setQueryData<Entry[]>(dayKey(day), (entries) => entries && applyChange(entries, change))
      return { previous: before.filter(({ id }) => ids.has(id)) }
    },
    onSuccess: (_data, { change }, { previous }) => {
      const known = new Set(previous.map(({ id }) => id))
      if (change.type === 'save') rememberUse(client, change.rows.filter(({ id }) => !known.has(id)))
    },
    onError: (error, variables, context) => {
      if (context) {
        client.setQueryData<Entry[]>(
          dayKey(variables.day),
          (entries) =>
            entries &&
            applyChange(applyChange(entries, { type: 'remove', rows: variables.change.rows }), {
              type: 'save',
              rows: context.previous,
            }),
        )
      }
      showToast(errorMessage(error), { label: 'Reintentar', run: () => mutate(variables) })
    },
    onSettled: (_data, _error, { day }) => {
      // Solo tras el último cambio: recargar antes pisaría lo que aún se está guardando
      if (client.isMutating({ mutationKey: [DIARY] }) === 1) return client.invalidateQueries({ queryKey: dayKey(day) })
    },
  })
  const { mutate } = mutation

  return {
    save: (day: DayKey, rows: Entry[]) => mutate({ day, change: { type: 'save', rows } }),
    remove: (day: DayKey, rows: Entry[], text: string) => {
      mutate({ day, change: { type: 'remove', rows } })
      showToast(text, { label: 'Deshacer', run: () => mutate({ day, change: { type: 'save', rows } }) })
    },
    add: (day: DayKey, rows: Entry[], text: string) => {
      mutate({ day, change: { type: 'save', rows } })
      showToast(text, { label: 'Deshacer', run: () => mutate({ day, change: { type: 'remove', rows } }) })
    },
  }
}
