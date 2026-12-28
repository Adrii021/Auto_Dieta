# Trabajar en Auto Dieta

Guía para Adrián y Álvaro: cada uno en su rama y sin pisarse.

## La primera vez

Hace falta [Git](https://git-scm.com), [Node 24](https://nodejs.org) o posterior y haber aceptado la invitación al repositorio en GitHub.

```
git clone https://github.com/Adrii021/Auto_Dieta
cd Auto_Dieta
git switch dev-alvaro
npm ci
npx playwright install chromium
```

(`dev-adrian` si eres Adrián.)

Copia `.env.example` como `.env.local` y rellena la URL y la clave *publishable* de Supabase, que te pasa Adrián. **No crees otro proyecto ni apliques migraciones**: las tablas ya están. Después:

```
npm run dev
```

## Cada día

1. Antes de empezar, trae lo último de `main` a tu rama:

   ```
   git switch dev-alvaro
   git pull
   git fetch origin
   git merge origin/main
   npm ci
   ```

2. Haz un cambio pequeño y de un solo tema.
3. Compruébalo y súbelo:

   ```
   npm run check
   npm run test:e2e
   git add -A
   git commit -m "feat: lo que has hecho"
   git push
   ```

   En tu rama nada se publica: puedes subir lo que quieras.

## Pasar algo a la web

1. En GitHub, abre una **pull request** de tu rama a `main`.
2. Espera a que las comprobaciones salgan en verde.
3. Fusiónala con **Create a merge commit**. No uses *Squash*: las ramas son permanentes y después darían conflictos con cambios que ya estaban dentro.
4. En unos minutos está en https://adrii021.github.io/Auto_Dieta/. No borres la rama al terminar.
5. Avisa al otro para que traiga `main` a la suya.

## Ojo con la base de datos

De momento hay **un solo proyecto de Supabase**: lo que haces en local usa la misma base que la web publicada.

- Para hacer pruebas, crea una cuenta aparte y no uses la tuya de verdad. Si el registro está cerrado, Adrián puede añadirla desde el panel de Supabase.
- Una migración se nota en la web al instante. Habladlo antes, no edites una ya aplicada y no hagas cambios que rompan la versión publicada (borrar o renombrar columnas, por ejemplo).
- Las migraciones las aplica Adrián, desde `main`, con `npx supabase db push --remote`.

## Para no pisarse

- Decíos en qué estáis, por carpetas: `src/features/recipes`, `src/features/scanner`…
- Avisad antes de tocar lo común: `src/ui`, `src/domain`, `src/lib`, `src/app` y `package.json`.
- Ideas sueltas: [IDEAS.md](IDEAS.md). Decisiones que afecten a los dos: [DECISIONS.md](DECISIONS.md).

## Con Claude Code

Abre la carpeta del proyecto y lee solo `CLAUDE.md`. Dile quién eres y en qué rama estás, por ejemplo: "Soy Álvaro, trabajo en `dev-alvaro`. Quiero…".
