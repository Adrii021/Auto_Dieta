import { hasUnknown, type Nutrients, type OptionalKey } from '@/domain/nutrition'
import { formatGrams, formatKcal } from '@/domain/numbers'

/** Orden de la etiqueta española. */
const ROWS: { key: keyof Nutrients; label: string; sub?: boolean }[] = [
  { key: 'kcal', label: 'Energía' },
  { key: 'fat', label: 'Grasas' },
  { key: 'saturated', label: 'Saturadas', sub: true },
  { key: 'carbs', label: 'Hidratos de carbono' },
  { key: 'sugars', label: 'Azúcares', sub: true },
  { key: 'fiber', label: 'Fibra' },
  { key: 'protein', label: 'Proteínas' },
  { key: 'salt', label: 'Sal' },
]

const cell = (nutrients: Nutrients, key: keyof Nutrients, partial: boolean) => {
  const value = nutrients[key]
  if (key === 'kcal') return `${formatKcal(nutrients.kcal)} kcal`
  if (value === null) return <span aria-label="Sin datos">–</span>
  return `${partial ? '≥ ' : ''}${formatGrams(value, 'detail')} g`
}

export function NutrientTable({
  columns,
  incomplete = [],
}: {
  columns: { label: string; nutrients: Nutrients }[]
  incomplete?: readonly OptionalKey[]
}) {
  const unknown = incomplete.length > 0 || columns.some(({ nutrients }) => hasUnknown(nutrients))
  return (
    <div>
      <table className="w-full">
        <thead>
          <tr className="text-sm text-muted">
            <th scope="col" className="py-2 text-left font-normal">
              <span className="sr-only">Nutriente</span>
            </th>
            {columns.map(({ label }) => (
              <th key={label} scope="col" className="py-2 pl-3 text-right font-normal">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ key, label, sub }) => (
            <tr key={key}>
              <th scope="row" className={`py-1.5 text-left font-normal ${sub ? 'pl-4 text-muted' : ''}`}>
                {label}
              </th>
              {columns.map((column) => (
                <td key={column.label} className="whitespace-nowrap py-1.5 pl-3 text-right">
                  {cell(column.nutrients, key, (incomplete as readonly string[]).includes(key))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {unknown && (
        <p className="mt-2 text-sm text-muted">
          {incomplete.length > 0
            ? '≥ significa que a algún ingrediente le falta ese dato: el total real puede ser mayor.'
            : '– significa que no tenemos ese dato.'}
        </p>
      )}
    </div>
  )
}
