# Decisiones

Qué, por qué y qué se descartó. Las decisiones de partida están en [SPEC.md](SPEC.md), B13.

## 2026-12-28

- **Nombre visible "Auto Dieta" y consulta a Open Food Facts en el primer escaneo.** Son las propuestas por defecto de B14.
- **Las estimaciones de Open Food Facts se tratan como desconocidas.** La API v3.6 mezcla en `aggregated_set` valores de etiqueta con otros calculados a partir de los ingredientes (`source: "estimate"`). La app pide comparar con la etiqueta, así que un valor estimado confundiría. Descartado: mostrarlos con un aviso.
