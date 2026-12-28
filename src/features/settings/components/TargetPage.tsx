import { toDayKey } from '@/domain/dates'
import { targetFor } from '@/domain/targets'
import { QueryView, Screen, showToast, useGoBack } from '@/ui'
import { useTargets } from '../hooks'
import { TargetForm } from './TargetForm'

export function TargetPage() {
  const targets = useTargets()
  const goBack = useGoBack('/ajustes')
  return (
    <Screen title="Objetivo diario" back="/ajustes">
      <p className="mb-4 text-muted">Vale desde hoy. Los días anteriores conservan el que tenían.</p>
      <QueryView query={targets}>
        {(history) => (
          <TargetForm
            current={targetFor(history, toDayKey())}
            submitLabel="Guardar"
            onSaved={() => {
              showToast('Objetivo guardado')
              goBack()
            }}
          />
        )}
      </QueryView>
    </Screen>
  )
}
