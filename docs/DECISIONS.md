# Decisiones

Qué, por qué y qué se descartó. Las decisiones de partida están en [SPEC.md](SPEC.md), B13.

## 2026-12-28

- **Nombre visible "Auto Dieta" y consulta a Open Food Facts en el primer escaneo.** Son las propuestas por defecto de B14.
- **Las estimaciones de Open Food Facts se tratan como desconocidas.** La API v3.6 mezcla en `aggregated_set` valores de etiqueta con otros calculados a partir de los ingredientes (`source: "estimate"`). La app pide comparar con la etiqueta, así que un valor estimado confundiría. Descartado: mostrarlos con un aviso.
- **Open Food Facts y el `User-Agent`.** Su documentación pide uno propio, pero el navegador no deja cambiarlo y no ofrece alternativa para apps web en las lecturas. Se envía solo el origen de la página.
- **Bebidas de Open Food Facts en ml.** Llegan como `per: "100g"` aunque la etiqueta sea por 100 ml (comprobado con Coca-Cola). Si la ración o el envase van en ml, se propone "por 100 ml"; se puede cambiar en el formulario.
- **"2.200" son dos mil doscientos.** Los campos aceptan coma y punto, pero un punto seguido de exactamente tres cifras se lee como millares, que es como se escribe aquí y como la propia app muestra los números. "0.125" sigue siendo un decimal.
- **Un total incompleto se guarda como desconocido en el diario.** Si a un ingrediente le falta la fibra, la receta la enseña con "≥", pero la entrada guarda `null`: el diario no tiene dónde anotar que el dato es parcial.
- **Cambiar la cantidad de una entrada parte de su copia.** Si el alimento no ha cambiado se recalcula desde él, para no arrastrar redondeos; si se ha editado, manda la copia guardada.
- **"Repetir la de ayer" usa los valores actuales** del alimento, porque crea entradas nuevas. Desaparece cuando ya está todo repetido.
- **Los días anteriores al primer objetivo** enseñan lo que llevas, sin cifra de lo que falta. Descartado: aplicarles el primer objetivo, porque ese día no existía.
- **Los ids los pone la app** y se guarda con `upsert`: si se pierde la respuesta y se reintenta, no se duplica.
- **Los paneles viven en la URL.** El botón "atrás" de Android los cierra y el escáner puede abrir directamente la cantidad.
- **Realtime fuera del build.** `supabase-js` lo incluye siempre y no se usa: un alias en `vite.config.ts` lo cambia por `src/lib/realtimeStub.ts` y ahorra unos 17 kB en el arranque.
- **`motion/mini` en vez de `motion` completo.** El completo sumaba unos 45 kB para animar un aviso; las barras van con CSS.
- **`zxing-wasm` como dependencia directa**, en la versión exacta que pide `barcode-detector`, para servir su `.wasm` desde la app. Al subir una hay que subir la otra.
- **`idb-keyval`** para la caché en IndexedDB: hacerlo a mano son más líneas que la librería (0,4 kB).
- **`@axe-core/playwright`** (solo desarrollo) comprueba contraste y accesibilidad de todas las pantallas en los dos temas.
- **e2e sobre Postgres en memoria.** El Supabase simulado ejecuta las migraciones reales en PGlite, con sus restricciones y RLS. Descartado: respuestas fijas, que no detectarían un cambio de esquema.
- **`src/lib/database.types.ts` escrito a mano** hasta tener proyecto de Supabase. `tests/db/types.test.ts` comprueba que coincide con las migraciones.
- **`features/*/routes.ts`** exporta las pantallas y solo lo importa el router. Así `index.ts` no arrastra pantallas enteras al arranque.

## Avisos conocidos

- `npm audit` señala 4 avisos moderados en `minimatch`, dentro de `workbox-build`. Solo se usa al compilar; no llega a la web publicada.

## Después de publicar

- **Un solo proyecto de Supabase** para desarrollo y para la web, en vez de los dos de B3. Es más sencillo para dos personas; a cambio, una migración se nota en la web al instante. Si empieza a molestar, se crea otro para desarrollo.
- **Las pull requests se fusionan con merge commit**, no con *squash*: `dev-adrian` y `dev-alvaro` son permanentes, y con *squash* git no reconocería lo que ya se ha fusionado.
