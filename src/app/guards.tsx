import { Navigate, Outlet } from 'react-router'
import { useAuth } from '@/features/auth'
import { onboardingStep, type OnboardingStep } from '@/features/onboarding'
import { activeMeals, useMeals, useTargets } from '@/features/settings'
import { LoadFailed, Loading } from '@/ui'
import { UserData } from './UserData'

const Wait = () => (
  <main className="mx-auto max-w-120 px-4 pt-14">
    <Loading />
  </main>
)

/** Pantallas de acceso: si ya se ha entrado, sobran. */
export function OnlyGuests() {
  const auth = useAuth()
  if (auth.status === 'loading') return <Wait />
  return auth.status === 'in' ? <Navigate to="/" replace /> : <Outlet />
}

export function OnlyUsers() {
  const auth = useAuth()
  if (auth.status === 'loading') return <Wait />
  if (auth.status === 'out') return <Navigate to="/entrar" replace />
  return (
    <UserData key={auth.user.id} userId={auth.user.id}>
      <Outlet />
    </UserData>
  )
}

/** Con los primeros pasos a medias solo se ve `/bienvenida`; al terminarlos, deja de verse. */
export function OnboardingGate({ children }: { children?: (step: Exclude<OnboardingStep, 'done'>) => React.ReactNode }) {
  const targets = useTargets()
  const meals = useMeals()
  if (!targets.data || !meals.data) {
    const failed = [targets, meals].find((query) => !query.data && (query.isError || query.isPaused))
    if (!failed) return <Wait />
    return (
      <main className="mx-auto max-w-120 px-4 pt-14">
        <LoadFailed
          onRetry={() => {
            void targets.refetch()
            void meals.refetch()
          }}
        />
      </main>
    )
  }
  const step = onboardingStep(targets.data, activeMeals(meals.data))
  if (children) return step === 'done' ? <Navigate to="/" replace /> : children(step)
  return step === 'done' ? <Outlet /> : <Navigate to="/bienvenida" replace />
}
