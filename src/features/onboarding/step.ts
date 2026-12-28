export type OnboardingStep = 'target' | 'meals' | 'done'

/** Completo cuando hay un objetivo y al menos una comida activa. */
export function onboardingStep(targets: readonly unknown[], activeMeals: readonly unknown[]): OnboardingStep {
  if (targets.length === 0) return 'target'
  return activeMeals.length === 0 ? 'meals' : 'done'
}
