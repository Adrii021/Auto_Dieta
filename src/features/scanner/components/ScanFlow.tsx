import { onlineManager } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import {
  emptyFoodForm,
  findByBarcode,
  FoodForm,
  productToForm,
  useFoods,
  type Food,
  type FoodFormInput,
} from '@/features/foods'
import type { FoodSource } from '@/lib/database.types'
import { lookupProduct } from '@/lib/openFoodFacts'
import { Loading, QueryView, Screen } from '@/ui'
import { ScannerView } from './ScannerView'

const NOTICES = {
  complete: 'Comprueba que coinciden con la etiqueta. Solo tendrás que hacerlo esta vez.',
  incomplete: 'De este producto faltan datos. Complétalos con la etiqueta; solo tendrás que hacerlo esta vez.',
  missing: 'Este producto no está en Open Food Facts. Copia los datos de la etiqueta; solo tendrás que hacerlo esta vez.',
  failed: 'Open Food Facts no responde ahora. Puedes copiar los datos de la etiqueta.',
  offline: 'Estás sin conexión, así que no se puede buscar el producto. Para guardarlo también hará falta internet.',
}

interface Found {
  code: string
  initial: FoodFormInput
  source: FoodSource
  notice: string
}

type Step = { kind: 'scan' } | { kind: 'searching' } | ({ kind: 'form' } & Found)

async function search(code: string): Promise<Found> {
  const manual = (notice: string): Found => ({ code, initial: emptyFoodForm(), source: 'manual', notice })
  if (!onlineManager.isOnline()) return manual(NOTICES.offline)
  try {
    const product = await lookupProduct(code)
    if (!product) return manual(NOTICES.missing)
    return {
      code,
      initial: productToForm(product),
      source: 'open_food_facts',
      notice: product.complete ? NOTICES.complete : NOTICES.incomplete,
    }
  } catch {
    return manual(NOTICES.failed)
  }
}

interface ScanFlowProps {
  onFood: (food: Food) => void
  onClose: () => void
  submitLabel: string
}

/** Escanear → biblioteca → Open Food Facts → formulario. Acaba siempre con un alimento de la biblioteca. */
export default function ScanFlow({ onFood, onClose, submitLabel }: ScanFlowProps) {
  const foods = useFoods()
  const [step, setStep] = useState<Step>({ kind: 'scan' })
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // Sin la biblioteca no se sabe si el producto es conocido
  if (!foods.data) {
    return (
      <Screen title="Escanear" onBack={onClose}>
        <QueryView query={foods}>{() => null}</QueryView>
      </Screen>
    )
  }
  const library = foods.data

  const handleCode = async (code: string) => {
    const known = findByBarcode(library, code)
    if (known) return onFood(known)
    setStep({ kind: 'searching' })
    const found = await search(code)
    if (mounted.current) setStep({ kind: 'form', ...found })
  }

  if (step.kind === 'scan') return <ScannerView onCode={(code) => void handleCode(code)} onClose={onClose} />
  if (step.kind === 'searching') {
    return (
      <Screen title="Buscando el producto" onBack={onClose}>
        <Loading label="Buscando el producto" />
      </Screen>
    )
  }
  return (
    <Screen title="Alimento nuevo" onBack={onClose}>
      <FoodForm
        initial={step.initial}
        barcode={step.code}
        source={step.source}
        notice={step.notice}
        submitLabel={submitLabel}
        onSaved={onFood}
      />
    </Screen>
  )
}
