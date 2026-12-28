import type { BrowserContext, Route } from '@playwright/test'
import { createDb } from '../db/harness.ts'

/**
 * Supabase simulado sobre Postgres real (PGlite) con las migraciones del repo: las peticiones de la app pasan
 * por las mismas restricciones, triggers y RLS que en producción. Solo entiende lo que la app usa.
 */

const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
}
const KEYS: Record<string, string> = { nutrition_targets: 'user_id,effective_from' }
const NAME = /^[a-z_0-9]+$/

const base64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')

function name(text: string): string {
  if (!NAME.test(text)) throw new Error(`Nombre no válido: ${text}`)
  return text
}

export async function createSupabase() {
  const { db } = await createDb()
  const users = new Map<string, { id: string; password: string }>()
  const state = { signupOpen: true, failWrites: false }

  const session = (email: string, id: string) => {
    const expires_at = Math.floor(Date.now() / 1000) + 3600
    const user = { id, email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '' }
    const access_token = `${base64({ alg: 'HS256', typ: 'JWT' })}.${base64({ sub: id, email, exp: expires_at })}.c2ln`
    return { access_token, refresh_token: email, token_type: 'bearer', expires_in: 3600, expires_at, user }
  }

  async function auth(route: Route, path: string, grant: string | null) {
    const fail = (status: number, code: string) => route.fulfill({ status, headers: HEADERS, json: { code: status, error_code: code, msg: code } })
    if (path === 'logout') return route.fulfill({ status: 204, headers: HEADERS })
    const body = route.request().postDataJSON() as { email: string; password: string; refresh_token: string }
    if (path === 'signup') {
      if (!state.signupOpen) return fail(422, 'signup_disabled')
      if (users.has(body.email)) return fail(422, 'user_already_exists')
      const id = crypto.randomUUID()
      users.set(body.email, { id, password: body.password })
      await db.query('insert into auth.users (id) values ($1)', [id])
      return route.fulfill({ headers: HEADERS, json: session(body.email, id) })
    }
    const email = grant === 'refresh_token' ? body.refresh_token : body.email
    const user = users.get(email)
    if (!user || (grant === 'password' && user.password !== body.password)) return fail(400, 'invalid_credentials')
    return route.fulfill({ headers: HEADERS, json: session(email, user.id) })
  }

  function toSql(route: Route, table: string, search: URLSearchParams): [string, unknown[]] {
    const request = route.request()
    const params: unknown[] = []
    const where: string[] = []
    for (const [column, filter] of search) {
      if (['select', 'order', 'offset', 'limit', 'columns', 'on_conflict'].includes(column)) continue
      const value = filter.replace(/^(eq|in)\./, '')
      const list = filter.startsWith('in.') ? value.slice(1, -1).split(',') : [value]
      params.push(list.map((item) => item.replaceAll('"', '')))
      where.push(`${name(column)}::text = any($${params.length})`)
    }
    const filters = where.length ? `where ${where.join(' and ')}` : ''

    switch (request.method()) {
      case 'GET': {
        const order = (search.get('order') ?? '').split(',').map((part) => name(part.split('.')[0] ?? '')).join(', ')
        const select = (search.get('select') ?? '*').split(',').map((column) => (column.trim() === '*' ? '*' : name(column.trim())))
        return [`select ${select.join(', ')} from ${table} ${filters} order by ${order} limit ${Number(search.get('limit'))} offset ${Number(search.get('offset'))}`, params]
      }
      case 'DELETE':
        return [`delete from ${table} ${filters} returning *`, params]
      case 'PATCH': {
        const body = request.postDataJSON() as Record<string, unknown>
        const sets = Object.keys(body).map(name).map((column) => `${column} = r.${column}`)
        params.push(JSON.stringify(body))
        return [`update ${table} t set ${sets.join(', ')} from jsonb_populate_record(null::${table}, $${params.length}) r ${filters.replaceAll(/(where|and) /g, '$1 t.')} returning t.*`, params]
      }
      default: {
        const body = request.postDataJSON() as Record<string, unknown> | Record<string, unknown>[]
        const rows = Array.isArray(body) ? body : [body]
        const columns = Object.keys(rows[0] ?? {}).map(name)
        const conflict = search.get('on_conflict')?.split(',').map(name).join(',') ?? KEYS[table] ?? 'id'
        return [
          `insert into ${table} (${columns}) select ${columns} from jsonb_populate_recordset(null::${table}, $1)
           on conflict (${conflict}) do update set ${columns.map((column) => `${column} = excluded.${column}`)} returning *`,
          [JSON.stringify(rows)],
        ]
      }
    }
  }

  async function rest(route: Route, path: string, search: URLSearchParams) {
    const request = route.request()
    const reading = request.method() === 'GET'
    if (state.failWrites && !reading) return route.abort('connectionreset')
    const token = request.headers().authorization?.split('.')[1] ?? ''
    const { sub } = JSON.parse(Buffer.from(token, 'base64url').toString() || '{}') as { sub?: string }

    const [sql, params] = path.startsWith('rpc/')
      ? rpcSql(path.slice(4), request.postDataJSON() as Record<string, unknown>)
      : toSql(route, name(path), search)
    try {
      const rows = await db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [sub ?? ''])
        await tx.exec(`set local role ${sub ? 'authenticated' : 'anon'}`)
        // La conversión a JSON la hace Postgres, como en Supabase: los numeric salen como números
        const query = reading ? `select to_jsonb(q) as row from (${sql}) q` : `with q as (${sql}) select to_jsonb(q) as row from q`
        return (await tx.query<{ row: Record<string, unknown> }>(query, params)).rows.map(({ row }) => row)
      })
      if (path.startsWith('rpc/')) return route.fulfill({ headers: HEADERS, json: rows[0]?.result ?? null })
      const single = request.headers().accept?.includes('vnd.pgrst.object')
      return route.fulfill({ headers: HEADERS, json: single ? rows[0] : rows })
    } catch (error) {
      const { code = 'XX000', message } = error as { code?: string; message: string }
      return route.fulfill({ status: code === '23505' ? 409 : 400, headers: HEADERS, json: { code, message, details: null, hint: null } })
    }
  }

  function rpcSql(rpc: string, args: Record<string, unknown>): [string, unknown[]] {
    if (rpc === 'delete_my_account') return ['select delete_my_account()::text as result', []]
    return ['select save_recipe($1, $2, $3, $4) as result', [args.p_id, args.p_name, args.p_servings, JSON.stringify(args.p_items)]]
  }

  async function attach(context: BrowserContext) {
    await context.route('https://supabase.test/**', async (route) => {
      const url = new URL(route.request().url())
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: HEADERS })
      if (url.pathname.startsWith('/auth/v1/')) return auth(route, url.pathname.slice(9), url.searchParams.get('grant_type'))
      return rest(route, url.pathname.slice(9), url.searchParams)
    })
  }

  return { attach, state, db, close: () => db.close() }
}
