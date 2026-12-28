import { APP_NAME } from '@/config/app'
import { Button, ButtonLink, Empty } from '@/ui'

/** Se ve si algo se rompe al pintar o si no se puede descargar una parte de la app. */
export function CrashPage() {
  return (
    <main className="mx-auto max-w-120 pt-14">
      <Empty title="Algo ha fallado al abrir esta pantalla. Comprueba la conexión y recarga; tus datos están a salvo.">
        <Button onClick={() => location.reload()}>Recargar</Button>
      </Empty>
    </main>
  )
}

export function NotFoundPage() {
  return (
    <main className="mx-auto max-w-120 pt-14">
      <Empty title="Esta página no existe.">
        <ButtonLink to="/">Ir a Hoy</ButtonLink>
      </Empty>
    </main>
  )
}

export function ConfigErrorPage({ invalid }: { invalid: string[] }) {
  return (
    <main className="mx-auto max-w-120 space-y-4 px-4 pt-14">
      <h1 className="text-[22px] font-semibold">{APP_NAME} no está configurada</h1>
      <p>Faltan estas variables de entorno o su valor no es válido:</p>
      <ul className="space-y-1 rounded-panel bg-surface p-4">
        {invalid.map((name) => (
          <li key={name} className="break-all font-medium">
            {name}
          </li>
        ))}
      </ul>
      <p className="text-muted">
        En local, copia .env.example a .env.local, rellénalo y reinicia. En la web publicada, revisa las variables del
        repositorio en GitHub. El README lo explica paso a paso.
      </p>
    </main>
  )
}
