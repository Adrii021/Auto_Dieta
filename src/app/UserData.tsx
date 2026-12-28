import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { useState, type ReactNode } from 'react'
import { CACHE_MAX_AGE, createQueryClient, createUserPersister } from '@/lib/queryClient'

/** Una caché por usuario. Se monta con key={userId}: al cambiar de cuenta no queda nada de la anterior. */
export function UserData({ userId, children }: { userId: string; children: ReactNode }) {
  const [client] = useState(createQueryClient)
  const [persister] = useState(() => createUserPersister(userId))
  return (
    <PersistQueryClientProvider
      client={client}
      // La copia guardada se enseña ya, pero puede ser antigua: siempre se vuelve a pedir
      onSuccess={() => client.invalidateQueries()}
      persistOptions={{
        persister,
        maxAge: CACHE_MAX_AGE,
        buster: __APP_VERSION__,
        // También las que fallaron al actualizarse: siguen teniendo los últimos datos buenos
        dehydrateOptions: {
          shouldDehydrateQuery: (query) => query.state.data !== undefined,
          shouldDehydrateMutation: () => false,
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  )
}
