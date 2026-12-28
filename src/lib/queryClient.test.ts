import type { PersistedClient } from '@tanstack/react-query-persist-client'
import { clearUserCache, createUserPersister } from './queryClient'

const store = vi.hoisted(() => new Map<string, unknown>())
vi.mock('idb-keyval', () => ({
  get: async (key: string) => store.get(key),
  set: async (key: string, value: unknown) => void store.set(key, value),
  del: async (key: string) => void store.delete(key),
}))

const client = { timestamp: 1, buster: '', clientState: { queries: [], mutations: [] } } as PersistedClient

describe('caché por usuario', () => {
  beforeEach(() => {
    store.clear()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('guarda separada por usuario', async () => {
    const [a, b] = [createUserPersister('a'), createUserPersister('b')]
    void a.persistClient(client)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await a.restoreClient()).toEqual(client)
    expect(await b.restoreClient()).toBeUndefined()
  })
  it('al salir, una escritura pendiente no la revive', async () => {
    void createUserPersister('a').persistClient(client)
    await clearUserCache('a')
    await vi.advanceTimersByTimeAsync(5000)
    expect(store.size).toBe(0)
  })
})
