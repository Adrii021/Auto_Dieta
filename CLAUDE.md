# CLAUDE.md: Auto Dieta

App web móvil instalable (PWA) para contar calorías y macronutrientes sin hacer cuentas. Escaneas o eliges lo que has comido, y la app te dice **qué llevas y qué te falta** para llegar a tu objetivo del día.

**Repositorio:** https://github.com/Adrii021/Auto_Dieta (público, rama principal `main`)
**Web publicada:** https://adrii021.github.io/Auto_Dieta/

El nombre visible, "Auto Dieta", vive en una sola constante (`src/config/app.ts`) y en el manifest, para poder cambiarlo en un minuto.

Este archivo tiene dos partes:

- **Parte A, reglas permanentes.** Se aplican siempre, en todas las ramas.
- **Parte B, especificación de la base.** Se usa para construir la v0.1. En la fase 0 se mueve a `docs/SPEC.md`, para que este archivo quede corto y no gaste contexto en cada sesión.

---

# PARTE A. REGLAS PERMANENTES

## A1. Cómo trabajar

- Habla en español. Interfaz en español de España. Código, nombres de archivo y tipos en inglés; el valor `racion`, que ya está en la base de datos, se queda así.
- **Pregunta antes de decidir** cuando la respuesta cambie lo que ve el usuario, el modelo de datos, los costes o la seguridad. Haz las preguntas juntas, con una opción recomendada. Los detalles pequeños y reversibles los decides tú y los cuentas al terminar.
- Si algo de este documento resulta ser incorrecto o está desfasado, dilo y propón el cambio. No lo esquives en silencio.
- Trabaja por fases (B12). Al acabar cada una: pasa `npm run check`, haz commit, resume lo hecho en pocas líneas y espera el visto bueno antes de la siguiente.
- No digas que algo funciona sin haberlo ejecutado. Si algo no lo puedes comprobar (la cámara de un móvil real, por ejemplo), dilo y explica cómo probarlo.
- No añadas funciones que no estén en la especificación. Si se te ocurre algo bueno, apúntalo en `docs/IDEAS.md`.
- No añadas dependencias sin justificar por qué no basta con lo que hay.
- Pide permiso antes de: el primer push, aplicar migraciones a un proyecto real de Supabase y cualquier acción destructiva.

## A2. Stack

| Pieza | Elección |
|---|---|
| Interfaz | React 19 + TypeScript **6.0** en modo `strict` |
| Build | Vite 8 |
| Estilos | Tailwind CSS 4, con tokens en variables CSS |
| Rutas | React Router 8 con `createHashRouter` |
| Datos remotos | TanStack Query 5 + `@supabase/supabase-js` 2 |
| Formularios | React Hook Form + Zod 4 |
| Backend | Supabase (Postgres, Auth, RLS) |
| Escáner | `barcode-detector` 3 (ZXing en WebAssembly) |
| PWA | `vite-plugin-pwa` 2 |
| Movimiento | `motion`; paneles inferiores con `vaul` |
| Iconos y fuente | `lucide-react`, `@fontsource-variable/geist` |
| Tests | Vitest, Testing Library, PGlite (SQL y RLS), Playwright |

Requiere **Node 24 LTS o posterior**. Fíjalo en `.nvmrc` y en `engines`. Haz commit de `package-lock.json`.

**No subas a TypeScript 7** sin comprobarlo antes: a fecha de diciembre de 2026, `typescript-eslint` solo admite versiones anteriores a la 6.1. Instala con `typescript@~6.0`.

## A3. Comandos

Deben funcionar igual en Windows, macOS y Linux. Nada de scripts de bash en `package.json`.

```
npm run dev          # desarrollo en local
npm run dev:phone    # HTTPS en la red local, para probar la cámara en el móvil
npm run build        # typecheck + build de producción
npm run preview      # sirve el build
npm run lint
npm run typecheck
npm run test         # unitarios, componentes y base de datos (PGlite)
npm run test:e2e     # Playwright, tamaño móvil
npm run check        # lint + typecheck + test + build. Obligatorio antes de cada commit
```

## A4. Estructura

```
src/
  app/            # router, proveedores, layout, barra de navegación
  config/         # nombre de la app, variables de entorno validadas con Zod
  domain/         # lógica pura: nutrición, fechas, códigos de barras. Sin React ni red
  features/
    auth/  onboarding/  today/  diary/  foods/  recipes/  scanner/  settings/
      components/  hooks/  api.ts  schemas.ts
  lib/            # cliente de Supabase, Open Food Facts, query client
  ui/             # componentes base reutilizables (Button, Sheet, Field…)
  styles/
supabase/migrations/
tests/db/  tests/e2e/  tests/fixtures/
docs/
```

- Una feature no importa archivos internos de otra: solo lo que exporte su `index.ts`. Lo compartido sube a `domain/`, `lib/` o `ui/`. Así dos personas pueden trabajar en paralelo sin pisarse.
- Los componentes no llaman a Supabase ni a `fetch` directamente. Pasan por `features/*/api.ts` y sus hooks.
- `domain/` se prueba siempre con tests.

## A5. Reglas de dominio que no se rompen

1. Los nutrientes de un alimento se guardan **siempre por 100 g o por 100 ml**.
2. Cada entrada del diario guarda **una copia de los valores calculados**. Editar o borrar un alimento no cambia los días pasados.
3. Se redondea **solo al mostrar**. Los totales se suman con los valores guardados, nunca con los redondeados.
4. Un nutriente desconocido es `null`, **nunca 0**. En pantalla se ve "–", y si a un total le faltan datos se indica.
5. Las fechas del diario son días locales `YYYY-MM-DD`. No uses `toISOString()` para obtener el día: en España, de madrugada, devuelve el anterior.
6. Los objetivos tienen histórico. Cambiar el de hoy no altera los días pasados.
7. Los códigos de barras son texto, no números: pueden empezar por 0.

## A6. Seguridad y privacidad

- El repositorio y el JavaScript publicado son **públicos**. En el cliente solo van la URL de Supabase y la clave *publishable*. La clave *secret* o `service_role` no aparece jamás en el código, en `VITE_*`, en los logs ni en el repo.
- La seguridad real está en RLS. **Toda tabla nueva** lleva RLS activado, permisos explícitos, política por `user_id` y un test que demuestre que otro usuario no puede leerla ni modificarla.
- Valida con Zod todo lo que llegue de fuera: formularios, Open Food Facts y variables de entorno.
- Lo que alguien come es información delicada. Sin analítica, publicidad ni rastreadores. No registres datos del diario en consola.
- Al cerrar sesión se borra la caché local de datos del usuario.

## A7. Ramas y colaboración

- `main`: estable y desplegada. Nadie sube directamente; se entra por pull request con el CI en verde.
- `dev-adrian` y `dev-alvaro`: una para Adrián y otra para Álvaro.
- Para juntar ideas: PR a `main`, pequeña y con un solo tema. Después, la otra rama se actualiza desde `main` enseguida. Cuanto más tiempo pasen separadas, peor será el conflicto.
- Commits con [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`.
- **Migraciones:** una migración ya compartida no se edita, se crea otra. El nombre lleva fecha y hora (`npx supabase migration new nombre`) para que no choquen entre ramas. Avisad antes de cambiar una tabla existente.
- Las decisiones importantes se anotan en `docs/DECISIONS.md`: qué, por qué y qué se descartó.

## A8. Calidad mínima

Algo está terminado cuando:

- `npm run check` pasa sin errores ni avisos nuevos.
- Tiene resueltos los estados de **carga, vacío, error y sin conexión**.
- Se ve bien a 360, 390 y 430 px de ancho, en claro y en oscuro.
- Se puede usar con teclado y lector de pantalla, con zonas táctiles de al menos 44 × 44 px.
- No hay `any`, `@ts-ignore`, `console.log` ni textos de relleno.

---

# PARTE B. ESPECIFICACIÓN DE LA BASE (v0.1)

## B1. Objetivo

De momento es una app **para Adrián y Álvaro**, no para el público. Aun así, cada uno tiene su cuenta y sus datos separados.

Una persona llega del supermercado, escanea un yogur, pone cuánto ha comido y ve al momento cuánto le queda del día. La segunda vez que coma ese yogur, la app **ya lo conoce** y registrarlo cuesta un par de toques.

**La base tiene éxito si:**

- Registrar un alimento ya conocido lleva **3 toques o menos** desde la pantalla principal (escanear cuenta como uno).
- El usuario nunca tiene que sumar ni hacer una regla de tres.
- Otra persona puede clonar el repo, seguir el README y tenerla en marcha.

**Entra en la base:**

- Cuenta obligatoria con email y contraseña.
- Objetivo diario de calorías, proteínas, carbohidratos y grasas.
- Comidas del día a elección de cada usuario.
- Diario por comidas, con lo que llevas y lo que te falta.
- Escáner de códigos de barras.
- Biblioteca personal de alimentos y recetas propias.
- Ajustes, exportación de datos y borrado de cuenta.
- PWA instalable, desplegada en GitHub Pages.

**No entra** (anótalo en `docs/IDEAS.md`): buscador en bases de datos externas, foto con IA, planes de comidas semanales, calculadora de calorías recomendadas, seguimiento de peso, estadísticas semanales, biblioteca compartida entre usuarios, login con Google, registro sin conexión, notificaciones, integración con Apple Health y funciones sociales.

## B2. Limitaciones ya comprobadas

Verificadas en diciembre de 2026. Tenlas en cuenta desde el principio.

1. **GitHub Pages solo sirve archivos estáticos.** No hay servidor propio: el cliente habla directamente con Supabase y con Open Food Facts.
2. **La app se publica en una subruta** (`https://adrii021.github.io/Auto_Dieta/`). Las mayúsculas y el guion bajo cuentan: `/auto_dieta/` da error 404. La `base` de Vite, manifest, iconos, service worker y archivo WASM deben respetarla.
3. **Safari en iPhone no trae activado `BarcodeDetector`.** Hay que usar la versión de `barcode-detector` basada en WebAssembly.
4. **La cámara exige HTTPS** (o `localhost`). De ahí `npm run dev:phone`.
5. **El correo integrado de Supabase no sirve para usuarios normales**: solo entrega a miembros del equipo del proyecto y a unos 2 mensajes por hora. Para confirmar cuentas o recuperar contraseñas hace falta un SMTP propio.
6. **En iPhone, la PWA instalada y Safari no comparten almacenamiento.** Un enlace del correo se abre en Safari y puede romper el proceso, así que los correos usarán **códigos numéricos** que se escriben en la app, no enlaces.
7. **El plan gratuito de Supabase** pausa los proyectos con poca actividad durante una semana y admite 2 activos. Si se pausa, se reactiva desde el panel.
8. **Open Food Facts cambió su formato nutricional** en la API v3.5. Casi todos los ejemplos de internet usan el campo antiguo `nutriments`. No los copies: ver B7.

## B3. Lo que tiene que hacer una persona

Pide estos pasos cuando toquen, uno a uno, explicando dónde se hace clic. No bloquees las fases que no dependan de ellos.

1. ~~Crear el repositorio en GitHub.~~ Hecho. Debe seguir siendo **público**: con una cuenta gratuita, Pages lo exige. Falta invitar a Álvaro en Settings → Collaborators.
2. Crear dos proyectos en Supabase, en una región europea: `auto-dieta-dev` (compartido por las dos ramas) y `auto-dieta-prod` (solo `main`). Son los 2 del plan gratuito. Si ya hay otro proyecto en uso, empezad solo con uno.
3. Copiar la URL y la clave *publishable* de desarrollo en `.env.local`.
4. En Supabase, Authentication: poner la longitud mínima de contraseña en 10. **Desactivar "Confirm email" mientras no haya SMTP propio**, porque si no nadie podrá registrarse.
5. En GitHub, Settings → Pages → Source: **GitHub Actions**.
6. En GitHub, Settings → Secrets and variables → Actions → **Variables**: `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` de producción.
7. Proteger `main`: exigir pull request y CI en verde (después del primer push).
8. **Cerrar el registro.** La web es pública y cualquiera que la encuentre podría crearse una cuenta. Cuando Adrián y Álvaro tengan la suya en producción, desactivar "Allow new users to sign up" en Supabase, Authentication. La app debe mostrar entonces "El registro está cerrado", no un error genérico.

Consecuencia que debe quedar clara en el README: **sin SMTP no hay recuperación de contraseña por correo**. Para dos personas es suficiente: si uno la olvida, el administrador del proyecto se la cambia desde Supabase. Antes de abrir la app al público habría que configurarlo.

## B4. Variables de entorno

`.env.example`, sin valores reales:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_BASE_PATH=/
VITE_ENABLE_EMAIL_FLOWS=false
```

Se validan al arrancar con Zod. Si falta alguna, muestra una pantalla que diga cuál, no una página en blanco. En el despliegue, `VITE_BASE_PATH` es `/Auto_Dieta/`. Sácalo del nombre del repositorio que da GitHub Actions, sin pasarlo a minúsculas.

`VITE_ENABLE_EMAIL_FLOWS` activa la confirmación y la recuperación por código. Con `false`, "He olvidado mi contraseña" no aparece.

## B5. Base de datos

Guarda este SQL como primera migración en `supabase/migrations/<fecha>_base.sql`. Está probado sobre Postgres (PGlite): creación, aislamiento entre usuarios, recetas e histórico.

```sql
create type public.base_unit as enum ('g','ml');
create type public.food_source as enum ('manual','open_food_facts');

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- Objetivos con histórico: vale el último effective_from <= día consultado
create table public.nutrition_targets (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  effective_from date not null,
  kcal numeric(7,2) not null check (kcal > 0 and kcal <= 10000),
  protein_g numeric(6,2) not null check (protein_g >= 0),
  carbs_g numeric(6,2) not null check (carbs_g >= 0),
  fat_g numeric(6,2) not null check (fat_g >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, effective_from)
);

-- Comidas del día: las define cada usuario (nombre, orden y hora orientativa)
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 30),
  position integer not null default 0,
  usual_time time,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index meals_user_name on public.meals (user_id, lower(trim(name)))
  where archived_at is null;

-- Biblioteca personal. Nutrientes SIEMPRE por 100 g o 100 ml
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  barcode text check (barcode ~ '^([0-9]{8}|[0-9]{13,14})$'),
  name text not null check (char_length(trim(name)) between 1 and 120),
  brand text check (char_length(brand) <= 80),
  base_unit public.base_unit not null default 'g',
  kcal_100 numeric(7,2) not null check (kcal_100 between 0 and 1000),
  protein_100 numeric(6,2) not null check (protein_100 between 0 and 150),
  carbs_100 numeric(6,2) not null check (carbs_100 between 0 and 150),
  fat_100 numeric(6,2) not null check (fat_100 between 0 and 150),
  sugars_100 numeric(6,2) check (sugars_100 >= 0),
  saturated_100 numeric(6,2) check (saturated_100 >= 0),
  fiber_100 numeric(6,2) check (fiber_100 >= 0),
  salt_100 numeric(6,2) check (salt_100 >= 0),
  serving_label text check (char_length(serving_label) <= 40),
  serving_amount numeric(8,2) check (serving_amount > 0),
  source public.food_source not null default 'manual',
  is_favorite boolean not null default false,
  last_amount numeric(8,2),
  last_used_at timestamptz,
  use_count integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index foods_user_barcode on public.foods (user_id, barcode)
  where barcode is not null and archived_at is null;
create index foods_user_recent on public.foods (user_id, last_used_at desc nulls last);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  servings numeric(6,2) not null default 1 check (servings > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.recipe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipe_id uuid not null,
  food_id uuid not null,
  amount numeric(8,2) not null check (amount > 0),
  position integer not null default 0,
  foreign key (recipe_id, user_id) references public.recipes (id, user_id) on delete cascade,
  foreign key (food_id, user_id) references public.foods (id, user_id)
);
create index recipe_items_recipe on public.recipe_items (recipe_id, user_id);
create index recipe_items_food on public.recipe_items (food_id, user_id);

-- Diario: guarda una FOTO de los valores; editar un alimento no altera el pasado
create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date date not null,
  meal_id uuid not null,
  food_id uuid,
  recipe_id uuid,
  name text not null,
  amount numeric(8,2) not null check (amount > 0),
  unit text not null check (unit in ('g','ml','racion')),
  kcal numeric(9,2) not null check (kcal >= 0),
  protein_g numeric(8,2) not null check (protein_g >= 0),
  carbs_g numeric(8,2) not null check (carbs_g >= 0),
  fat_g numeric(8,2) not null check (fat_g >= 0),
  sugars_g numeric(8,2),
  saturated_g numeric(8,2),
  fiber_g numeric(8,2),
  salt_g numeric(8,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(food_id, recipe_id) <= 1),
  foreign key (meal_id, user_id) references public.meals (id, user_id),
  foreign key (food_id, user_id) references public.foods (id, user_id)
    on delete set null (food_id),
  foreign key (recipe_id, user_id) references public.recipes (id, user_id)
    on delete set null (recipe_id)
);
create index diary_user_date on public.diary_entries (user_id, entry_date);
create index diary_meal on public.diary_entries (meal_id, user_id);
create index diary_food on public.diary_entries (food_id, user_id);
create index diary_recipe on public.diary_entries (recipe_id, user_id);

create function public.register_food_use() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.food_id is not null then
    update public.foods
       set last_amount = new.amount, last_used_at = now(), use_count = use_count + 1
     where id = new.food_id and user_id = new.user_id;
  end if;
  return new;
end $$;
create trigger diary_register_use after insert on public.diary_entries
  for each row execute function public.register_food_use();

create trigger touch before update on public.nutrition_targets for each row execute function public.touch_updated_at();
create trigger touch before update on public.meals for each row execute function public.touch_updated_at();
create trigger touch before update on public.foods for each row execute function public.touch_updated_at();
create trigger touch before update on public.recipes for each row execute function public.touch_updated_at();
create trigger touch before update on public.diary_entries for each row execute function public.touch_updated_at();

-- Seguridad: cada usuario solo ve y toca lo suyo
do $$
declare t text;
begin
  foreach t in array array['nutrition_targets','meals','foods','recipes','recipe_items','diary_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy own_rows on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Guarda receta e ingredientes en una sola transacción. p_items: [{"food_id":"…","amount":120}]
create function public.save_recipe(p_id uuid, p_name text, p_servings numeric, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'recipe_without_items';
  end if;
  if p_id is null then
    insert into public.recipes (name, servings) values (p_name, p_servings) returning id into v_id;
  else
    update public.recipes set name = p_name, servings = p_servings where id = p_id returning id into v_id;
    if v_id is null then raise exception 'recipe_not_found'; end if;
    delete from public.recipe_items where recipe_id = v_id;
  end if;
  insert into public.recipe_items (recipe_id, food_id, amount, position)
  select v_id, (i.value->>'food_id')::uuid, (i.value->>'amount')::numeric, i.ordinality::int
    from jsonb_array_elements(p_items) with ordinality as i;
  return v_id;
end $$;

-- Borrado de cuenta: solo puede borrar la propia
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.save_recipe(uuid, text, numeric, jsonb) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.save_recipe(uuid, text, numeric, jsonb) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
```

Por qué es así:

- Las claves foráneas incluyen `user_id` porque RLS no se aplica al comprobarlas. Con una clave normal, alguien podría enlazar el alimento de otra persona.
- **Archivar, no borrar:** "Eliminar" un alimento o receta rellena `archived_at`. Desaparece de la biblioteca, pero las recetas que lo usan siguen funcionando.
- **Las comidas son filas, no una lista fija:** cada usuario pone las que quiera. También se archivan en vez de borrarse, así los días pasados las conservan. Si se cambia el nombre de una, cambia en todo el historial.
- `last_amount` permite proponer la cantidad de la última vez. Lo actualiza un trigger, no el cliente.

**Tests de base de datos** (`tests/db/`, con PGlite, sin Docker). Simula los roles `anon` y `authenticated`, el esquema `auth`, `auth.users` y una función `auth.uid()` que lea `request.jwt.claim.sub`. Comprueba al menos:

- El usuario B no puede leer, editar, borrar ni enlazar nada del usuario A.
- `anon` no puede hacer nada.
- No se puede apuntar comida en una comida de otro usuario, ni tener dos activas con el mismo nombre.
- Una comida archivada conserva sus entradas del diario.
- No se puede repetir un código de barras activo, pero sí tras archivar el alimento.
- Editar un alimento no cambia las entradas anteriores del diario.
- `save_recipe` es atómica: si un ingrediente falla, la receta queda como estaba.
- `delete_my_account` borra los datos propios y no los ajenos.

Genera los tipos con `npx supabase gen types typescript` y haz commit de `src/lib/database.types.ts`.

## B6. Cálculos (`src/domain/nutrition.ts`)

Funciones puras, con tests escritos antes que el código:

```
entrada      = valor_por_100 × cantidad / 100          (guardar con 2 decimales)
receta total = suma de sus ingredientes
por ración   = receta total / raciones
restante     = objetivo − consumido                    (puede ser negativo)
kcal         = kJ / 4,184                              (solo si no vienen las kcal)
```

- Usa las kcal de la etiqueta. No las recalcules a partir de los macros.
- Si `4·proteínas + 4·carbohidratos + 9·grasas` se aleja más de un 20 % (y más de 20 kcal) de lo indicado, muestra un aviso suave: "Revisa los datos, las calorías no cuadran con los macros". Nunca bloquees: la fibra, los polialcoholes y el alcohol lo explican a veces.
- Al mostrar: kcal sin decimales; gramos sin decimales en los resúmenes y con uno en el detalle. Usa `Intl.NumberFormat('es-ES')`.
- Los campos numéricos aceptan coma y punto. `1,5` es uno y medio.
- En un total con nutrientes desconocidos, suma los conocidos y márcalo como incompleto.

**Casos de prueba obligatorios**

| Caso | Resultado |
|---|---|
| Yogur de 60 kcal, 4 P, 5 C y 3 G por 100 g; comes 125 g | 75 kcal, 5 P, 6,25 C, 3,75 G |
| Receta con 250 g de ese yogur, 2 raciones; comes 1 | 75 kcal, 5 P, 6,25 C, 3,75 G |
| Objetivo 2200 kcal, llevas 2320 | 120 kcal por encima |
| 418,4 kJ, sin kcal | 100 kcal |
| Fibra desconocida | "–", no "0 g" |
| Registro a las 00:30 del 29 de diciembre en Madrid | cuenta para el 29 |

## B7. Escáner y Open Food Facts

**Flujo**

1. Botón central de la barra → cámara trasera a pantalla completa, con marco guía.
2. Se detecta el código. Exige dos lecturas iguales seguidas y un dígito de control válido.
3. Se busca en **la biblioteca del usuario**, ya cargada en memoria. **Si está, va directo a la cantidad, sin ninguna petición externa.**
4. Si no está, se consulta Open Food Facts **una sola vez**. Los datos se muestran en un formulario editable: "Comprueba que coinciden con la etiqueta". Al guardar, el alimento queda en la biblioteca para siempre.
5. Si no existe o faltan datos, se abre el alta manual con el código y lo que se sepa ya puesto.
6. Tras guardar, se pasa a la cantidad. Nunca se devuelve al usuario al principio.

**Escáner**

- Importa `barcode-detector/ponyfill` para tener el mismo comportamiento en todos los móviles. Cárgalo solo al abrir el escáner.
- Sirve el `.wasm` desde la propia app (importado con `?url`), no desde un CDN. Comprueba en la documentación de la versión instalada cómo se indica la ruta.
- Formatos: `ean_13`, `ean_8`, `upc_a`, `upc_e`. Convierte UPC-A a EAN-13 añadiendo un 0 delante, y expande UPC-E.
- Analiza unos 8 fotogramas por segundo, sin solapar lecturas.
- Detén la cámara al detectar, salir o pasar la app a segundo plano.
- Linterna solo si el dispositivo la admite. Vibración breve solo donde exista.
- Siempre visible: **"Escribir el código"**. Es la salida si no hay cámara o se niega el permiso. En ese caso, explica cómo volver a activarlo.
- Los EAN-13 que empiezan por 2 suelen ser de peso variable (carne, fruta de la tienda) y pueden cambiar en cada compra. Avisa y ofrece guardar el alimento sin código.

**Open Food Facts**

- `GET https://world.openfoodfacts.org/api/v3.6/product/{codigo}?fields=…`. Fija la versión en la URL: sin ella puede llegar el formato antiguo.
- Los nutrientes están en `nutrition.aggregated_set.nutrients.<clave>`, con su valor y su unidad. Úsalos **solo** si `per` es `100g` o `100ml` y `preparation` es `as_sold`. Si no, trata el producto como incompleto.
- Claves esperadas: `energy-kcal`, `energy-kj`, `proteins`, `carbohydrates`, `sugars`, `fat`, `saturated-fat`, `fiber`, `salt`. Convierte según la unidad indicada.
- **Antes de escribir el adaptador**, haz una petición real a un producto conocido (Nutella: `3017620422003`), confirma la estructura y que responde desde el navegador (CORS), y guarda la respuesta en `tests/fixtures/`. Si difiere de lo descrito aquí, manda la respuesta real.
- Límite: 15 lecturas por minuto y por IP. Nada de reintentos automáticos en bucle. Espera máxima de 8 segundos y luego alta manual.
- La API pide un `User-Agent` propio, que el navegador no deja cambiar. Mira en su documentación actual si hay una alternativa para apps web.
- Todo pasa por `src/lib/openFoodFacts.ts`, que devuelve un tipo propio. El resto de la app no conoce su formato.
- Licencia: datos bajo ODbL. Muestra "Datos de Open Food Facts" con enlace en la ficha del alimento y en Ajustes. No descargues sus fotos en la base.

## B8. Pantallas

Navegación inferior: **Hoy · Escanear (central, destacado) · Alimentos**. Ajustes se abre desde el icono superior de Hoy.

### Acceso
Entrar y crear cuenta. Errores claros y sin revelar si un email está registrado. Gestores de contraseñas compatibles (`autocomplete` correcto). La sesión se mantiene.

### Primeros pasos
Dos pasos.

**1. Objetivo.** "¿Cuál es tu objetivo diario?", con kcal, proteínas, carbohidratos y grasas. Mientras escribe, muestra cuántas kcal suman los macros y si se parecen a las indicadas, sin impedir continuar. No recomiendes cifras.

**2. Comidas.** "¿Qué comidas haces al día?". Propuestas: desayuno (08:00), almuerzo (11:00), comida (14:30), merienda (18:00) y cena (21:00), todas marcadas. Se pueden quitar, renombrar, reordenar y añadir otras ("Pre-entreno", "Postre"…). Mínimo 1, máximo 10.

Los primeros pasos están completos cuando existen un objetivo y al menos una comida activa. Si se corta a medias, se retoma donde se quedó sin duplicar nada.

### Hoy (pantalla principal)

```
┌──────────────────────────────┐
│ ‹   Hoy, lun 28 dic   ›    ⚙ │
│                              │
│   Te faltan                  │
│   640 kcal                   │
│   1.560 de 2.200             │
│   ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░         │
│                              │
│   Proteínas   98/150  −52 g  │
│   ▓▓▓▓▓▓▓▓▓▓▓░░░░░░          │
│   Carbos     170/220  −50 g  │
│   ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░          │
│   Grasas      50/70   −20 g  │
│   ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░          │
│                              │
│  Desayuno          320 kcal  │
│   Yogur natural · 125 g   75 │
│   Avena · 65 g           245 │
│   + Añadir                   │
│  Comida            760 kcal  │
│   …                          │
├──────────────────────────────┤
│   Hoy       ( ▥ )  Alimentos │
└──────────────────────────────┘
```

- Lo que **falta** es la cifra protagonista. Lo consumido es secundario.
- Al pasarse: "120 kcal por encima", con el mismo tono neutro. Sin rojo, regañinas ni felicitaciones por comer menos.
- Cambiar de día con flechas, deslizando o con un calendario. "Volver a hoy" si estás en otro día.
- Se muestran **las comidas del usuario, en su orden**. Las vacías ocupan una sola línea. En días pasados, una comida archivada aparece solo si tiene entradas.
- Tocar una entrada: editar cantidad, moverla de comida o eliminarla. Eliminar ofrece **Deshacer** en vez de pedir confirmación.
- En cada comida, "Repetir la de ayer" si ayer hubo algo.

### Añadir (panel inferior)
Un campo que filtra **tu biblioteca**, con pestañas Recientes, Favoritos y Recetas, y botones Escanear y Crear alimento. La comida propuesta es la activa con la hora orientativa más cercana; si ninguna tiene hora, la primera. Siempre se puede cambiar.

### Cantidad (panel inferior)
Teclado numérico, valor de la última vez ya puesto, botón de ración ("1 envase, 125 g") si existe y unidad visible. Mientras escribes ves en vivo las kcal, los macros y **cuánto te quedaría**. Un botón con el nombre de la comida elegida: "Añadir a Merienda".

### Alimentos
Pestañas Alimentos y Recetas. Búsqueda, favoritos, ficha, crear, editar y eliminar (archivar). El formulario sigue el orden de la etiqueta española: energía, grasas, saturadas, hidratos, azúcares, fibra, proteínas, sal. Obligatorios solo nombre, kcal, proteínas, hidratos y grasas.

### Receta
Nombre, raciones e ingredientes de tu biblioteca (también escaneando). Total y valores por ración en vivo.

### Ajustes
Objetivo diario, **mis comidas** (añadir, renombrar, ordenar, hora orientativa y quitar, siempre con una activa como mínimo), tema (sistema, claro, oscuro), instalar la app, exportar mis datos (JSON), cerrar sesión, eliminar cuenta (escribiendo ELIMINAR), créditos, versión y el aviso: "Auto Dieta es una herramienta de registro, no sustituye el consejo de un profesional sanitario".

En iPhone, instalar se explica con pasos (Compartir → Añadir a pantalla de inicio), porque no se puede abrir el diálogo por código.

## B9. Diseño

**Limpio y minimalista.** La referencia es una buena app nativa del iPhone, no un panel web: una cifra grande, mucho aire y casi ningún adorno. El color sirve para distinguir los macros y marcar la acción principal, nada más.

Tokens, con contraste comprobado (mínimo 4,5:1 para texto):

| Token | Claro | Oscuro |
|---|---|---|
| fondo | `#F6F7F9` | `#0E1014` |
| superficie | `#FFFFFF` | `#181B21` |
| texto | `#14171C` | `#F2F4F7` |
| texto secundario | `#5C6470` | `#9BA3B0` |
| acento | `#1F5EFF` | `#7DA2FF` |
| texto sobre acento | `#FFFFFF` | `#0E1014` |
| proteínas | `#C2410C` | `#FB923C` |
| carbohidratos | `#0F766E` | `#2DD4BF` |
| grasas | `#7C3AED` | `#B794F6` |
| error | `#B42318` | `#F97066` |

- Fuente Geist. Cifra principal de unos 56 px, títulos de 20 a 22, texto de 16, secundario de 13 a 14. Números con `tabular-nums` para que no bailen.
- Campos de formulario de 16 px como mínimo: con menos, iPhone hace zoom solo.
- Espaciado en múltiplos de 4. Radios: 12 en controles, 20 en paneles. Separa con espacio y fondo antes que con bordes y sombras.
- Evita: tarjetas dentro de tarjetas, degradados, efecto cristal, emojis como iconos, etiquetas en mayúsculas y anillos de progreso con brillo.
- Movimiento corto (150 a 250 ms) y con sentido: el panel sube, la barra avanza, la cifra cambia. Respeta `prefers-reduced-motion`.
- El color nunca es la única pista: cada macro lleva su nombre.
- Respeta `env(safe-area-inset-*)`, usa `100dvh` y comprueba que el teclado no tape el botón principal.
- Textos en segunda persona, cortos y concretos. Los errores dicen qué ha pasado y qué hacer.

Antes de construir todas las pantallas, haz **Hoy y Cantidad** con datos de ejemplo, enséñalas y espera la aprobación del estilo.

## B10. Sin conexión y rendimiento

- La app abre sin conexión y enseña los últimos datos cargados (caché de TanStack Query en IndexedDB, separada por usuario).
- **Para guardar hace falta conexión.** Si no hay, se avisa y no se pierde lo escrito. Una cola de sincronización bien hecha es un proyecto aparte.
- El service worker guarda los archivos de la app. **No** guarda respuestas de Supabase.
- Versión nueva: aviso "Hay una actualización" con botón. No recargues por sorpresa.
- Al añadir, editar o eliminar, la pantalla responde al instante y se revierte si falla el servidor. Desactiva el botón mientras se guarda, para evitar duplicados.
- JavaScript inicial por debajo de 200 kB comprimido, sin contar el escáner. Lighthouse móvil: accesibilidad ≥ 95 y rendimiento ≥ 90.

## B11. Despliegue

- `.github/workflows/ci.yml`: en cada pull request y en las ramas `dev-*`, ejecuta `npm ci`, `npm run check` y los e2e.
- `.github/workflows/deploy.yml`: al entrar en `main`, comprueba, compila y publica con las acciones oficiales de Pages. Usa sus versiones mayores actuales y los permisos mínimos.
- Las migraciones de producción se aplican **a mano** desde `main` (`npx supabase db push`), antes de desplegar el código que las necesita.
- Solo `main` se publica. Las ramas se prueban en local.
- Playwright usa respuestas simuladas de Supabase y Open Food Facts. El CI no depende de servicios externos ni de claves.

## B12. Fases

Para al final de cada una y espera el visto bueno.

**Fase 0. Preparación.**
Lee todo este archivo. Haz juntas las preguntas que cambien el resultado. El repositorio ya existe y está vacío: trabaja en su clon, sin volver a iniciar git ni crear otro remoto (si `origin` no apunta a él, avisa). Haz un primer commit con este archivo tal cual. Después mueve la Parte B a `docs/SPEC.md` y deja aquí la Parte A con un enlace. Crea `docs/IDEAS.md` y `docs/DECISIONS.md`.
*Listo cuando:* no quedan dudas importantes abiertas.

**Fase 1. Esqueleto.**
Proyecto, herramientas, estructura, tokens, componentes base, navegación, PWA y CI.
*Listo cuando:* `npm run check` pasa y el build funciona servido bajo `/Auto_Dieta/`.

**Fase 2. Estilo.**
Hoy y Cantidad con datos de ejemplo, en claro y oscuro.
*Listo cuando:* el estilo está aprobado.

**Fase 3. Dominio y base de datos.**
Cálculos, fechas, códigos de barras, migración y tests de RLS.
*Listo cuando:* pasan los casos de B5 y B6.

**Fase 4. Cuenta y objetivo.**
Registro, entrada, salida, primeros pasos (objetivo y comidas), "mis comidas" y rutas protegidas.
*Listo cuando:* dos cuentas reales de prueba no ven nada la una de la otra.

**Fase 5. Alimentos y diario.**
Biblioteca, alta manual, añadir, editar, eliminar, deshacer, cambio de día y repetir comida.
*Listo cuando:* se puede registrar un día completo sin escáner.

**Fase 6. Escáner.**
Cámara, biblioteca primero, Open Food Facts y alternativas.
*Listo cuando:* funciona en un iPhone y un Android reales, y el segundo escaneo del mismo producto no hace peticiones externas. Pide a la persona que lo pruebe.

**Fase 7. Recetas y ajustes.**
Recetas, tema, exportación, eliminación de cuenta, instalación y créditos.

**Fase 8. Pulido y publicación.**
Revisa todas las pantallas a los tres anchos y en los dos temas, con textos largos, sin conexión y con lector de pantalla. Escribe el README: qué es, capturas, puesta en marcha desde cero y cómo colaborar. Con permiso, sube `main`, comprueba la web publicada, etiqueta `v0.1.0` y crea `dev-adrian` y `dev-alvaro`.

**Recorrido e2e mínimo:** crear cuenta → poner objetivo → quitar una comida y añadir "Pre-entreno" → escribir un código → revisar y guardar → registrar 125 g → ver bajar lo que falta → repetir el mismo código sin petición externa → editar → eliminar y deshacer → cerrar sesión.

## B13. Decisiones tomadas

| Decisión | Motivo | Descartado |
|---|---|---|
| PWA en GitHub Pages | Un solo código, gratis, sin tiendas | App nativa: Apple cobra cuota anual y no se aloja en Pages |
| Supabase | Login, Postgres y permisos sin servidor propio | Firebase: peor encaje para recetas y totales relacionados |
| `createHashRouter` | Pages no redirige rutas internas | Truco del `404.html`: responde con error 404 |
| Biblioteca por usuario | Rápida, privada y corregible a tu gusto | Catálogo compartido: exige moderar datos ajenos. Idea para después |
| Consulta externa solo la primera vez | Evita copiar etiquetas a mano; después ya no hace falta | Alta siempre manual |
| Comidas configurables por usuario | Cada uno come a su manera | Lista fija de comidas |
| Copia de valores en el diario | El pasado no cambia al corregir un alimento | Calcular siempre desde el alimento |

## B14. Preguntas para la fase 0

Hazlas antes de empezar, con estas propuestas por defecto:

1. ¿El nombre que se ve en la app es "Auto Dieta"? *(sí; el repositorio no cambia)*
2. ¿Está bien consultar Open Food Facts la primera vez que se escanea un producto? *(sí)*

Ya decidido, no lo vuelvas a preguntar: las ramas son `dev-adrian` y `dev-alvaro`, cada usuario elige sus comidas, y la app es de momento solo para ellos dos, sin recuperación de contraseña por correo.