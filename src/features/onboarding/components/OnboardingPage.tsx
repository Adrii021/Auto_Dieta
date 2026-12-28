import { useState } from 'react'
import { MealsForm, TargetForm, defaultMeals } from '@/features/settings'
import { Button, Screen } from '@/ui'
import { signOut } from '@/features/auth'

/** Cada paso se guarda al terminarlo, así que al volver se retoma en el que falte. */
export function OnboardingPage({ step }: { step: 'target' | 'meals' }) {
  const [proposal] = useState(defaultMeals)
  const title = step === 'target' ? '¿Cuál es tu objetivo diario?' : '¿Qué comidas haces al día?'
  return (
    <Screen title={title}>
      <p className="mb-6 text-muted">
        {step === 'target'
          ? 'Paso 1 de 2. Pon tus cifras; podrás cambiarlas cuando quieras.'
          : 'Paso 2 de 2. Quita, renombra, ordena o añade las que quieras.'}
      </p>
      {step === 'target' ? (
        <TargetForm current={null} submitLabel="Continuar" onSaved={() => scrollTo(0, 0)} />
      ) : (
        <MealsForm initial={proposal} saved={[]} submitLabel="Empezar" onSaved={() => scrollTo(0, 0)} />
      )}
      <Button variant="plain" className="mt-2" onClick={() => void signOut()}>
        Cerrar sesión
      </Button>
    </Screen>
  )
}
