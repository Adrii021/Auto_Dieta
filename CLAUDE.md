# CLAUDE.md: Auto Dieta

App web móvil instalable (PWA) para contar calorías y macronutrientes sin hacer cuentas. Escaneas o eliges lo que has comido, y la app te dice **qué llevas y qué te falta** para llegar a tu objetivo del día.

**Repositorio:** https://github.com/Adrii021/Auto_Dieta (público, rama principal `main`)
**Web publicada:** https://adrii021.github.io/Auto_Dieta/

El nombre visible, "Auto Dieta", vive en una sola constante (`src/config/app.ts`) y en el manifest, para poder cambiarlo en un minuto.

Este archivo contiene las **reglas permanentes**: se aplican siempre, en todas las ramas. La especificación de la base (B1 a B14) está en [docs/SPEC.md](docs/SPEC.md); las decisiones, en [docs/DECISIONS.md](docs/DECISIONS.md).

**Estado:** la base (v0.1.0) está terminada y publicada. Ahora Adrián y Álvaro la amplían por separado, cada uno en su rama. Cómo se trabaja: [docs/COLABORAR.md](docs/COLABORAR.md).

---

# PARTE A. REGLAS PERMANENTES

## A1. Cómo trabajar

- Habla en español. Interfaz en español de España. Código, nombres de archivo y tipos en inglés; el valor `racion`, que ya está en la base de datos, se queda así.
- **Pregunta antes de decidir** cuando la respuesta cambie lo que ve el usuario, el modelo de datos, los costes o la seguridad. Haz las preguntas juntas, con una opción recomendada. Los detalles pequeños y reversibles los decides tú y los cuentas al terminar.
- Si algo de este documento resulta ser incorrecto o está desfasado, dilo y propón el cambio. No lo esquives en silencio.
- Antes de tocar nada, mira en qué rama estás. Se trabaja en `dev-adrian` o `dev-alvaro`, nunca en `main`; si no sabes con quién hablas, pregúntalo.
- Haz cambios pequeños y de un solo tema. Al acabar cada uno: pasa `npm run check`, haz commit y resume lo hecho en pocas líneas. Si es grande, acuerda antes las partes.
- No digas que algo funciona sin haberlo ejecutado. Si algo no lo puedes comprobar (la cámara de un móvil real, por ejemplo), dilo y explica cómo probarlo.
- No añadas funciones que no te hayan pedido. Si se te ocurre algo bueno, apúntalo en `docs/IDEAS.md`.
- No añadas dependencias sin justificar por qué no basta con lo que hay.
- Pide permiso antes de: subir o fusionar algo en `main`, aplicar migraciones a un proyecto real de Supabase y cualquier acción destructiva.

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
- **Migraciones:** una migración ya compartida no se edita, se crea otra. El nombre lleva fecha y hora (`npx supabase migration new nombre`) para que no choquen entre ramas. Avisad antes de cambiar una tabla existente. Hay un solo proyecto de Supabase, el de la web publicada: las aplica Adrián desde `main`.
- Las decisiones importantes se anotan en `docs/DECISIONS.md`: qué, por qué y qué se descartó.

## A8. Calidad mínima

Algo está terminado cuando:

- `npm run check` pasa sin errores ni avisos nuevos.
- Tiene resueltos los estados de **carga, vacío, error y sin conexión**.
- Se ve bien a 360, 390 y 430 px de ancho, en claro y en oscuro.
- Se puede usar con teclado y lector de pantalla, con zonas táctiles de al menos 44 × 44 px.
- No hay `any`, `@ts-ignore`, `console.log` ni textos de relleno.
