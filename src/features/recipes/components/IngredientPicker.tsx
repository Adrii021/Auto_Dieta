import { Plus, ScanBarcode } from 'lucide-react'
import { useState } from 'react'
import { activeFoods, byRecent, FoodRowText, rowClass, searchFoods, type Food } from '@/features/foods'
import { Button, Empty, Field, Sheet } from '@/ui'

interface IngredientPickerProps {
  open: boolean
  foods: readonly Food[]
  onClose: () => void
  onPick: (food: Food) => void
  onScan: () => void
  onCreate: (name: string) => void
}

export function IngredientPicker({ open, foods, onClose, onPick, onScan, onCreate }: IngredientPickerProps) {
  const [query, setQuery] = useState('')
  const results = searchFoods(byRecent(activeFoods(foods)), query)
  return (
    <Sheet open={open} onClose={onClose} title="Añadir ingrediente">
      <Field
        label="Buscar en tu biblioteca"
        hideLabel
        type="search"
        placeholder="Buscar en tu biblioteca"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="my-3 grid grid-cols-2 gap-3">
        <Button variant="secondary" icon={ScanBarcode} onClick={onScan}>
          Escanear
        </Button>
        <Button variant="secondary" icon={Plus} onClick={() => onCreate(query)}>
          Crear
        </Button>
      </div>
      {results.length === 0 ? (
        <Empty title={query ? `Nada coincide con “${query}”.` : 'Aún no tienes alimentos.'} />
      ) : (
        <ul className="divide-y divide-track rounded-panel bg-surface">
          {results.map((food) => (
            <li key={food.id}>
              <button
                type="button"
                className={rowClass}
                onClick={() => {
                  setQuery('')
                  onPick(food)
                }}
              >
                <FoodRowText food={food} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
