import { readFileSync } from 'node:fs'
import { createDb } from './harness'

/** Los tipos se escriben a mano hasta tener proyecto: esto avisa si se separan de las migraciones. */
it('database.types.ts coincide con las migraciones', async () => {
  const source = readFileSync('src/lib/database.types.ts', 'utf8')
  const d = await createDb()
  const { rows } = await d.admin(
    `select table_name, column_name, is_nullable from information_schema.columns
     where table_schema = 'public' order by table_name, column_name`,
  )
  await d.db.close()

  const expected: Record<string, string[]> = {}
  for (const row of rows) {
    const list = (expected[String(row.table_name)] ??= [])
    list.push(`${row.column_name}${row.is_nullable === 'YES' ? '?' : ''}`)
  }
  const actual: Record<string, string[]> = {}
  for (const table of Object.keys(expected)) {
    const typeName = table.split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('')
    const body = new RegExp(`type ${typeName} = (Stamps & )?\\{([^}]*)\\}`).exec(source)
    const columns = [...(body?.[2] ?? '').matchAll(/(\w+): (.+)/g)].map((m) => `${m[1]}${m[2]?.includes('null') ? '?' : ''}`)
    if (body?.[1]) columns.push('created_at', 'updated_at')
    actual[table] = columns.sort()
  }
  for (const list of Object.values(expected)) list.sort()
  expect(actual).toEqual(expected)
}, 30_000)
