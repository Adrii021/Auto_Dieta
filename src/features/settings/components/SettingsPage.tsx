import { useMutation } from '@tanstack/react-query'
import { ChevronRight, Share, SquarePlus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { signOut, useAuth } from '@/features/auth'
import { assertOnline } from '@/lib/queryClient'
import { Button, FormError, Screen, Segmented } from '@/ui'
import { exportData } from '../exportData'
import { useInstall } from '../install'
import { useTheme, type Theme } from '../theme'
import { DeleteAccount } from './DeleteAccount'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm text-muted">{title}</h2>
      {children}
    </section>
  )
}

function Row({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="flex min-h-13 items-center justify-between px-4">
      {children}
      <ChevronRight size={20} aria-hidden className="text-muted" />
    </Link>
  )
}

function Install() {
  const { state, install } = useInstall()
  if (state === 'installed') return null
  return (
    <Section title="Instalar la app">
      {state === 'promptable' && (
        <Button variant="secondary" block onClick={install}>
          Instalar en este dispositivo
        </Button>
      )}
      {state === 'ios' && (
        <ol className="space-y-2 rounded-panel bg-surface p-4">
          <li className="flex items-center gap-2">
            1. Toca Compartir <Share size={18} aria-hidden /> en Safari
          </li>
          <li className="flex items-center gap-2">
            2. Elige “Añadir a pantalla de inicio” <SquarePlus size={18} aria-hidden />
          </li>
          <li>3. Ábrela desde el icono y entra con tu cuenta</li>
        </ol>
      )}
      {state === 'manual' && (
        <p className="rounded-panel bg-surface p-4">
          Abre el menú del navegador y elige “Instalar app” o “Añadir a pantalla de inicio”.
        </p>
      )}
    </Section>
  )
}

export function SettingsPage() {
  const auth = useAuth()
  const [theme, setTheme] = useTheme()
  const download = useMutation({
    mutationFn: async () => {
      assertOnline()
      await exportData()
    },
  })

  return (
    <Screen title="Ajustes" back="/">
      <div className="space-y-6 pt-2">
        <div className="divide-y divide-track rounded-panel bg-surface">
          <Row to="/ajustes/objetivo">Objetivo diario</Row>
          <Row to="/ajustes/comidas">Mis comidas</Row>
        </div>
        <Section title="Tema">
          <Segmented label="Tema" options={THEMES} value={theme} onChange={setTheme} />
        </Section>
        <Install />
        <Section title="Tus datos">
          <div className="space-y-2">
            <Button variant="secondary" block busy={download.isPending} onClick={() => download.mutate()}>
              Exportar mis datos
            </Button>
            <FormError error={download.error} />
          </div>
        </Section>
        <Section title={auth.status === 'in' && auth.user.email ? `Cuenta: ${auth.user.email}` : 'Cuenta'}>
          <div className="space-y-2">
            <Button variant="secondary" block onClick={() => void signOut()}>
              Cerrar sesión
            </Button>
            <DeleteAccount />
          </div>
        </Section>
        <footer className="space-y-2 text-sm text-muted">
          <p>Auto Dieta es una herramienta de registro, no sustituye el consejo de un profesional sanitario.</p>
          <p>
            La información de los productos que no conoces sale de{' '}
            <a href="https://es.openfoodfacts.org" target="_blank" rel="noreferrer" className="py-3 text-accent underline">
              Open Food Facts
            </a>
            . Datos de Open Food Facts, con licencia{' '}
            <a
              href="https://opendatacommons.org/licenses/odbl/1-0/"
              target="_blank"
              rel="noreferrer"
              className="py-3 text-accent underline"
            >
              ODbL
            </a>
            .
          </p>
          <p>Versión {__APP_VERSION__}</p>
        </footer>
      </div>
    </Screen>
  )
}
