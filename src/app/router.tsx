import { createHashRouter, Outlet, ScrollRestoration, type RouteObject } from 'react-router'
import { emailFlowsEnabled } from '@/config/env'
import { TodayPage } from '@/features/today/routes'
import { Toaster } from '@/ui/Toaster'
import { OfflineBanner, UpdateBanner } from './Banners'
import { CrashPage, NotFoundPage } from './ErrorPages'
import { OnboardingGate, OnlyGuests, OnlyUsers } from './guards'
import { TabLayout } from './TabBar'

const panels = () => import('@/features/diary/routes')
const auth = () => import('@/features/auth/routes')
const foods = () => import('@/features/foods/routes')
const onboarding = () => import('@/features/onboarding/routes')
const recipes = () => import('@/features/recipes/routes')
const scanner = () => import('@/features/scanner/routes')
const settings = () => import('@/features/settings/routes')

/** Trae el resto de pantallas cuando el móvil está libre, para que abran al instante. */
export function preloadScreens() {
  const load = () => {
    for (const screen of [panels, foods, scanner, settings, recipes]) void screen().catch(() => undefined)
  }
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 5000 })
  else setTimeout(load, 2000)
}

function Root() {
  return (
    <>
      <OfflineBanner />
      <Outlet />
      <Toaster />
      <UpdateBanner />
      <ScrollRestoration />
    </>
  )
}

const guestRoutes: RouteObject[] = [
  {
    path: '/entrar',
    lazy: async () => {
      const { AuthPage } = await auth()
      return { element: <AuthPage key="signIn" mode="signIn" /> }
    },
  },
  {
    path: '/crear-cuenta',
    lazy: async () => {
      const { AuthPage } = await auth()
      return { element: <AuthPage key="signUp" mode="signUp" /> }
    },
  },
]

const userRoutes: RouteObject[] = [
  {
    element: <TabLayout />,
    children: [
      { path: '/', element: <TodayPage /> },
      { path: '/alimentos', lazy: async () => ({ Component: (await foods()).FoodsPage }) },
      { path: '/recetas', lazy: async () => ({ Component: (await recipes()).RecipesPage }) },
    ],
  },
  { path: '/escanear', lazy: async () => ({ Component: (await scanner()).ScanPage }) },
  { path: '/alimentos/nuevo', lazy: async () => ({ Component: (await foods()).NewFoodPage }) },
  { path: '/alimentos/:id', lazy: async () => ({ Component: (await foods()).FoodPage }) },
  { path: '/alimentos/:id/editar', lazy: async () => ({ Component: (await foods()).EditFoodPage }) },
  { path: '/recetas/nueva', lazy: async () => ({ Component: (await recipes()).NewRecipePage }) },
  { path: '/recetas/:id', lazy: async () => ({ Component: (await recipes()).RecipePage }) },
  { path: '/recetas/:id/editar', lazy: async () => ({ Component: (await recipes()).EditRecipePage }) },
  { path: '/ajustes', lazy: async () => ({ Component: (await settings()).SettingsPage }) },
  { path: '/ajustes/objetivo', lazy: async () => ({ Component: (await settings()).TargetPage }) },
  { path: '/ajustes/comidas', lazy: async () => ({ Component: (await settings()).MealsPage }) },
]

export const createRouter = () =>
  createHashRouter([
    {
      element: <Root />,
      errorElement: <CrashPage />,
      HydrateFallback: () => null,
      children: [
        { element: <OnlyGuests />, children: guestRoutes },
        // Fuera de los dos grupos: al validar el código ya hay sesión, pero falta la contraseña nueva
        ...(emailFlowsEnabled
          ? [{ path: '/recuperar', lazy: async () => ({ Component: (await auth()).RecoverPage }) }]
          : []),
        {
          element: <OnlyUsers />,
          children: [
            {
              path: '/bienvenida',
              lazy: async () => {
                const { OnboardingPage } = await onboarding()
                return { element: <OnboardingGate>{(step) => <OnboardingPage key={step} step={step} />}</OnboardingGate> }
              },
            },
            { element: <OnboardingGate />, children: userRoutes },
          ],
        },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ])
