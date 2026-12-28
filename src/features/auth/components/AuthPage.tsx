import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { APP_DESCRIPTION, APP_NAME } from '@/config/app'
import { emailFlowsEnabled } from '@/config/env'
import { Button, Field, Notice, useTitle } from '@/ui'
import { signIn, signUp, type Credentials } from '../api'
import { authMessage } from '../messages'
import { signInSchema, signUpSchema } from '../schemas'
import { CodeForm } from './CodeForm'
import { PasswordField } from './PasswordField'

const TEXTS = {
  signIn: { title: 'Entrar', other: '¿No tienes cuenta?', link: 'Crear cuenta', to: '/crear-cuenta' },
  signUp: { title: 'Crear cuenta', other: '¿Ya tienes cuenta?', link: 'Entrar', to: '/entrar' },
}

export function AuthPage({ mode }: { mode: 'signIn' | 'signUp' }) {
  const texts = TEXTS[mode]
  useTitle(texts.title)
  const [failure, setFailure] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')
  const { register, handleSubmit, formState } = useForm<Credentials>({
    resolver: zodResolver(mode === 'signIn' ? signInSchema : signUpSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors, isSubmitting } = formState

  // Al entrar, la sesión cambia y el router lleva a la pantalla que toque
  const submit = handleSubmit(async (credentials) => {
    setFailure('')
    try {
      if (mode === 'signIn') await signIn(credentials)
      else if (!(await signUp(credentials))) {
        if (emailFlowsEnabled) setPendingEmail(credentials.email)
        else setFailure(authMessage({ code: 'email_not_confirmed' }, mode))
      }
    } catch (error) {
      setFailure(authMessage(error, mode))
    }
  })

  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col justify-center gap-8 px-4 py-8">
      <header>
        <h1 className="text-[28px] font-semibold">{APP_NAME}</h1>
        <p className="mt-1 text-muted">{APP_DESCRIPTION}</p>
      </header>
      {pendingEmail ? (
        <CodeForm email={pendingEmail} type="email" onDone={() => undefined} />
      ) : (
        <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
          <h2 className="text-xl font-semibold">{texts.title}</h2>
          <Field
            label="Email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            error={errors.email?.message}
            {...register('email')}
          />
          <PasswordField
            label="Contraseña"
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            error={errors.password?.message}
            hint={mode === 'signUp' && !errors.password ? 'Al menos 10 caracteres' : undefined}
            {...register('password')}
          />
          {failure && <Notice tone="error">{failure}</Notice>}
          <Button type="submit" block busy={isSubmitting}>
            {texts.title}
          </Button>
          {mode === 'signIn' && emailFlowsEnabled && (
            <Link to="/recuperar" className="flex min-h-11 items-center justify-center text-accent">
              He olvidado mi contraseña
            </Link>
          )}
        </form>
      )}
      <p className="flex items-center justify-center gap-1 text-muted">
        {texts.other}
        <Link to={texts.to} className="inline-flex min-h-11 items-center px-1 font-medium text-accent">
          {texts.link}
        </Link>
      </p>
    </main>
  )
}
