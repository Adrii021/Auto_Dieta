# Auto Dieta

App web para el móvil que cuenta calorías y macronutrientes sin que tengas que hacer cuentas. Escaneas o eliges lo que has comido, pones la cantidad y ves **cuánto te falta** para llegar a tu objetivo del día. La segunda vez que comes algo, la app ya lo conoce y apuntarlo son un par de toques.

**Web:** https://adrii021.github.io/Auto_Dieta/

| Hoy | Cantidad | Alimentos | Tema oscuro |
|---|---|---|---|
| ![Pantalla Hoy](docs/screenshots/hoy.png) | ![Poner la cantidad](docs/screenshots/cantidad.png) | ![Biblioteca](docs/screenshots/alimentos.png) | ![Hoy en oscuro](docs/screenshots/hoy-oscuro.png) |

Se puede instalar como una app. En iPhone: Safari → Compartir → Añadir a pantalla de inicio. En Android: Ajustes → Instalar, dentro de la propia app.

## Puesta en marcha

Necesitas [Node 24](https://nodejs.org) o posterior y una cuenta gratuita de [Supabase](https://supabase.com).

### 1. Código

```
git clone https://github.com/Adrii021/Auto_Dieta
cd Auto_Dieta
npm ci
```

### 2. Proyecto de Supabase

1. En supabase.com, **New project**, en una región europea. Para desarrollo, `auto-dieta-dev`.
2. **Authentication → Sign In / Providers → Email**: desactiva *Confirm email* y pon la longitud mínima de contraseña en 10. Con la confirmación activada nadie podría registrarse, porque el correo de serie de Supabase solo llega a los miembros del proyecto.
3. Crea las tablas. El `project-ref` es el código que aparece en la dirección del panel:

```
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push --remote
```

### 3. Variables

Copia `.env.example` como `.env.local` y rellena las dos primeras con los datos de tu proyecto (**Project Settings → API Keys**):

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
```

Usa la clave **publishable**, nunca la *secret*: todo lo que lleva `VITE_` acaba en una web pública. La app se niega a arrancar si detecta una clave secreta.

### 4. Arrancar

```
npm run dev
```

Para probar la cámara en el móvil hace falta HTTPS. Con el móvil en la misma wifi, `npm run dev:phone` muestra una dirección `https://192.168…`; el navegador avisará de que el certificado no es de confianza, y hay que aceptarlo.

## Comandos

| Comando | Para qué |
|---|---|
| `npm run dev` | Desarrollo en local |
| `npm run dev:phone` | HTTPS en la red local, para el móvil |
| `npm run check` | Lint, tipos, tests y build. Obligatorio antes de cada commit |
| `npm run test` | Unitarios, componentes y base de datos |
| `npm run test:e2e` | Recorridos completos en tamaño móvil. La primera vez: `npx playwright install chromium` |
| `npm run build` y `npm run preview` | Build de producción y su vista previa |

Los tests no necesitan Supabase ni claves: usan un Postgres en memoria con las migraciones reales.

## Publicar

Cada cambio que entra en `main` se comprueba y se publica en GitHub Pages. La primera vez:

1. **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables**: `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` del proyecto de producción.
3. **Settings → Branches**: protege `main` para exigir pull request y CI en verde.
4. Cuando todos tengáis cuenta, en Supabase, **Authentication → Sign In / Providers**, desactiva *Allow new users to sign up*. La web es pública y cualquiera que la encuentre podría registrarse.

Las migraciones de producción se aplican a mano desde `main` (`npx supabase db push --remote`), **antes** de publicar el código que las necesita.

### Contraseñas olvidadas

**No hay recuperación por correo**, porque haría falta un servidor SMTP propio. Si alguien olvida la suya, quien administra el proyecto se la cambia desde Supabase. Con un SMTP configurado y plantillas de correo que incluyan el código (`{{ .Token }}`), `VITE_ENABLE_EMAIL_FLOWS=true` activa la confirmación y la recuperación por código.

### Si la app deja de responder

El plan gratuito de Supabase pausa los proyectos tras una semana con poca actividad. Se reactivan desde su panel.

## Colaborar

**Si vas a trabajar en el proyecto, empieza por [docs/COLABORAR.md](docs/COLABORAR.md).** En resumen:

- `main` es la versión publicada y solo se entra por pull request. Cada persona trabaja en su rama: `dev-adrian` y `dev-alvaro`.
- Pull requests pequeñas y de un solo tema. Después de cada una, actualiza tu rama desde `main` enseguida.
- Commits con [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`…
- Una migración ya compartida no se edita: se crea otra con `npx supabase migration new nombre`. Si cambias tablas, actualiza `src/lib/database.types.ts`; un test avisa si se te olvida.

Las reglas del proyecto están en [CLAUDE.md](CLAUDE.md), la especificación en [docs/SPEC.md](docs/SPEC.md), las decisiones en [docs/DECISIONS.md](docs/DECISIONS.md) y lo que queda para más adelante en [docs/IDEAS.md](docs/IDEAS.md).

## Créditos

La información de los productos nuevos viene de [Open Food Facts](https://es.openfoodfacts.org), con licencia [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).

Auto Dieta es una herramienta de registro, no sustituye el consejo de un profesional sanitario.
