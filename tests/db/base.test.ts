// @vitest-environment node
import { createDb, insertId, USER_A, USER_B, type Run } from './harness'

type Db = Awaited<ReturnType<typeof createDb>>
let d: Db
let mealA: string
let foodA: string
let recipeA: string
let entryA: string

const DAY = '2026-12-28'
const addMeal = (run: Run, name: string) => insertId(run, 'insert into meals (name) values ($1)', [name])
const addFood = (run: Run, name: string, barcode: string | null = null) =>
  insertId(
    run,
    'insert into foods (name, barcode, kcal_100, protein_100, carbs_100, fat_100) values ($1, $2, 60, 4, 5, 3)',
    [name, barcode],
  )
const addEntry = (run: Run, meal: string, food: string | null, recipe: string | null = null) =>
  insertId(
    run,
    `insert into diary_entries (entry_date, meal_id, food_id, recipe_id, name, amount, unit, kcal, protein_g, carbs_g, fat_g)
     values ($1, $2, $3, $4, 'Yogur', 125, 'g', 75, 5, 6.25, 3.75)`,
    [DAY, meal, food, recipe],
  )
const saveRecipe = (run: Run, id: string | null, name: string, items: unknown) =>
  run('select save_recipe($1, $2, 2, $3) as id', [id, name, JSON.stringify(items)])

const TABLES = ['nutrition_targets', 'meals', 'foods', 'recipes', 'recipe_items', 'diary_entries']

beforeEach(async () => {
  d = await createDb()
  await d.a(`insert into nutrition_targets (effective_from, kcal, protein_g, carbs_g, fat_g) values ('${DAY}', 2200, 150, 220, 70)`)
  mealA = await addMeal(d.a, 'Desayuno')
  foodA = await addFood(d.a, 'Yogur', '3017620422003')
  recipeA = String((await saveRecipe(d.a, null, 'Bol', [{ food_id: foodA, amount: 250 }])).rows[0]?.id)
  entryA = await addEntry(d.a, mealA, foodA)
}, 30_000)

afterEach(() => d.db.close())

describe('aislamiento entre usuarios', () => {
  it('toda tabla pública tiene RLS y está cubierta por estos tests', async () => {
    const { rows } = await d.admin(
      `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1`,
    )
    expect(rows).toEqual([...TABLES].sort().map((relname) => ({ relname, relrowsecurity: true })))
  })

  it('B no lee, edita ni borra nada de A', async () => {
    for (const table of TABLES) {
      expect((await d.a(`select * from ${table}`)).rows, table).toHaveLength(1)
      expect((await d.b(`select * from ${table}`)).rows, table).toHaveLength(0)
      expect((await d.b(`update ${table} set user_id = user_id`)).affectedRows, table).toBe(0)
      expect((await d.b(`delete from ${table}`)).affectedRows, table).toBe(0)
      expect((await d.a(`select * from ${table}`)).rows, table).toHaveLength(1)
    }
  })

  it('B no puede escribir en nombre de A ni regalarle filas', async () => {
    await expect(d.b(`insert into meals (user_id, name) values ('${USER_A}', 'Intrusa')`)).rejects.toThrow(/row-level security/)
    await addMeal(d.b, 'Cena')
    await expect(d.b(`update meals set user_id = '${USER_A}'`)).rejects.toThrow(/row-level security/)
  })

  it('B no puede enlazar comidas, alimentos ni recetas de A', async () => {
    const mealB = await addMeal(d.b, 'Desayuno')
    const recipeB = await insertId(d.b, `insert into recipes (name) values ('Suya')`)
    await expect(addEntry(d.b, mealA, null)).rejects.toThrow(/foreign key/)
    await expect(addEntry(d.b, mealB, foodA)).rejects.toThrow(/foreign key/)
    await expect(addEntry(d.b, mealB, null, recipeA)).rejects.toThrow(/foreign key/)
    await expect(d.b('insert into recipe_items (recipe_id, food_id, amount) values ($1, $2, 1)', [recipeB, foodA])).rejects.toThrow(/foreign key/)
    await expect(saveRecipe(d.b, null, 'Robada', [{ food_id: foodA, amount: 1 }])).rejects.toThrow(/foreign key/)
    await expect(saveRecipe(d.b, recipeA, 'Robada', [{ food_id: foodA, amount: 1 }])).rejects.toThrow(/recipe_not_found/)
  })

  it('anon no puede hacer nada', async () => {
    for (const table of TABLES) {
      await expect(d.anon(`select * from ${table}`), table).rejects.toThrow(/permission denied/)
      await expect(d.anon(`delete from ${table}`), table).rejects.toThrow(/permission denied/)
      await expect(d.anon(`insert into ${table} default values`), table).rejects.toThrow(/permission denied/)
    }
    await expect(d.anon('select delete_my_account()')).rejects.toThrow(/permission denied/)
    await expect(saveRecipe(d.anon, null, 'x', [])).rejects.toThrow(/permission denied/)
  })
})

describe('comidas', () => {
  it('no hay dos activas con el mismo nombre', async () => {
    await expect(addMeal(d.a, ' desayuno ')).rejects.toThrow(/meals_user_name/)
    await d.a('update meals set archived_at = now() where id = $1', [mealA])
    await expect(addMeal(d.a, 'Desayuno')).resolves.toBeTruthy()
  })
  it('una archivada conserva sus entradas', async () => {
    await d.a('update meals set archived_at = now() where id = $1', [mealA])
    expect((await d.a('select id from diary_entries where meal_id = $1', [mealA])).rows).toEqual([{ id: entryA }])
  })
})

describe('alimentos', () => {
  it('un código activo no se repite, pero sí tras archivar', async () => {
    await expect(addFood(d.a, 'Otro', '3017620422003')).rejects.toThrow(/foods_user_barcode/)
    await expect(addFood(d.b, 'El de B', '3017620422003')).resolves.toBeTruthy()
    await d.a('update foods set archived_at = now() where id = $1', [foodA])
    await expect(addFood(d.a, 'Nuevo', '3017620422003')).resolves.toBeTruthy()
  })
  it('editar uno no cambia el diario', async () => {
    await d.a('update foods set kcal_100 = 999, name = $1', ['Otro'])
    const { rows } = await d.a('select name, kcal::float from diary_entries')
    expect(rows).toEqual([{ name: 'Yogur', kcal: 75 }])
  })
  it('recuerda la última cantidad', async () => {
    const { rows } = await d.a('select last_amount::float, use_count, last_used_at is not null as used from foods')
    expect(rows).toEqual([{ last_amount: 125, use_count: 1, used: true }])
  })
})

describe('save_recipe', () => {
  it('es atómica: si un ingrediente falla, todo queda como estaba', async () => {
    const read = async () => (await d.a('select r.name, i.food_id, i.amount::float from recipes r join recipe_items i on i.recipe_id = r.id')).rows
    const before = await read()
    await expect(saveRecipe(d.a, recipeA, 'Cambiada', [{ food_id: foodA, amount: 10 }, { food_id: USER_B, amount: 10 }])).rejects.toThrow()
    await expect(saveRecipe(d.a, recipeA, 'Cambiada', [{ food_id: foodA, amount: -1 }])).rejects.toThrow()
    await expect(saveRecipe(d.a, recipeA, 'Cambiada', [])).rejects.toThrow(/recipe_without_items/)
    expect(await read()).toEqual(before)
  })
  it('sustituye los ingredientes', async () => {
    await saveRecipe(d.a, recipeA, 'Bol grande', [{ food_id: foodA, amount: 300 }])
    expect((await d.a('select amount::float from recipe_items')).rows).toEqual([{ amount: 300 }])
  })
})

describe('delete_my_account', () => {
  it('borra lo propio y nada más', async () => {
    await addMeal(d.b, 'Cena')
    await addEntry(d.a, mealA, null, recipeA)
    await d.a('select delete_my_account()')
    for (const table of TABLES) {
      expect((await d.admin(`select * from ${table} where user_id = '${USER_A}'`)).rows, table).toHaveLength(0)
    }
    expect((await d.admin('select id from auth.users')).rows).toEqual([{ id: USER_B }])
    expect((await d.b('select name from meals')).rows).toEqual([{ name: 'Cena' }])
  })
})
