import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite, type Results } from '@electric-sql/pglite'

export const USER_A = '00000000-0000-4000-8000-00000000000a'
export const USER_B = '00000000-0000-4000-8000-00000000000b'

const MIGRATIONS = join(process.cwd(), 'supabase', 'migrations')

/** Lo mínimo de Supabase que necesitan las migraciones: roles, auth.users y auth.uid(). */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  -- Supabase concede todo por defecto: así se comprueba que la migración lo retira
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`

export type Row = Record<string, unknown>
export type Run = (sql: string, params?: unknown[]) => Promise<Results<Row>>

export async function createDb() {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'))
  }
  await db.query('insert into auth.users (id) values ($1), ($2)', [USER_A, USER_B])

  const as = (role: 'anon' | 'authenticated', user: string): Run => (sql, params) =>
    db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user])
      await tx.exec(`set local role ${role}`)
      return tx.query<Row>(sql, params)
    })

  return {
    db,
    a: as('authenticated', USER_A),
    b: as('authenticated', USER_B),
    anon: as('anon', ''),
    admin: ((sql, params) => db.query<Row>(sql, params)) as Run,
  }
}

export async function insertId(run: Run, sql: string, params?: unknown[]): Promise<string> {
  const { rows } = await run(`${sql} returning id`, params)
  return String(rows[0]?.id)
}
