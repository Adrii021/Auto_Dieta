import { fetchAll } from './supabase'

it('recorre todas las páginas', async () => {
  const all = Array.from({ length: 2300 }, (_, i) => i)
  const rows = await fetchAll(async (from, to) => ({ data: all.slice(from, to + 1), error: null }))
  expect(rows).toEqual(all)
})
it('propaga el error', async () => {
  await expect(fetchAll(async () => ({ data: null, error: new Error('x') }))).rejects.toThrow('x')
})
