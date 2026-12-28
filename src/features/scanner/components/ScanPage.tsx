import { Suspense } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { amountLink, readDestination } from '@/lib/links'
import { useGoBack } from '@/ui'
import { ScanFlow } from '..'

export function ScanPage() {
  const navigate = useNavigate()
  const goBack = useGoBack('/')
  const [search] = useSearchParams()
  return (
    <Suspense>
      <ScanFlow
        submitLabel="Guardar y poner cantidad"
        onClose={goBack}
        onFood={(food) => void navigate(amountLink({ food: food.id }, readDestination(search)), { replace: true })}
      />
    </Suspense>
  )
}
