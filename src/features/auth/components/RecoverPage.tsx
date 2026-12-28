import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { Button, Field, Notice, Screen, showToast } from '@/ui'
import { changePassword, sendRecoveryCode } from '../api'
import { authMessage } from '../messages'
import { emailSchema, passwordSchema } from '../schemas'
import { CodeForm } from './CodeForm'
import { PasswordField } from './PasswordField'

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const [failure, setFailure] = useState('')
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  })
  const submit = handleSubmit(async ({ email }) => {
    try {
      await sendRecoveryCode(email)
      onSent(email)
    } catch (error) {
      setFailure(authMessage(error, 'code'))
    }
  })
  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
      <Field label="Email" type="email" autoComplete="username" error={formState.errors.email?.message} {...register('email')} />
      {failure && <Notice tone="error">{failure}</Notice>}
      <Button type="submit" block busy={formState.isSubmitting}>
        Enviar código
      </Button>
    </form>
  )
}

function PasswordStep() {
  const navigate = useNavigate()
  const [failure, setFailure] = useState('')
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '' },
  })
  const submit = handleSubmit(async ({ password }) => {
    try {
      await changePassword(password)
      showToast('Contraseña cambiada')
      void navigate('/', { replace: true })
    } catch (error) {
      setFailure(authMessage(error, 'password'))
    }
  })
  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
      <PasswordField
        label="Contraseña nueva"
        autoComplete="new-password"
        error={formState.errors.password?.message}
        {...register('password')}
      />
      {failure && <Notice tone="error">{failure}</Notice>}
      <Button type="submit" block busy={formState.isSubmitting}>
        Cambiar contraseña
      </Button>
    </form>
  )
}

export function RecoverPage() {
  const [email, setEmail] = useState('')
  const [verified, setVerified] = useState(false)
  return (
    <Screen title="Recuperar contraseña" back="/entrar">
      <div className="pt-4">
        {verified ? (
          <PasswordStep />
        ) : email ? (
          <CodeForm email={email} type="recovery" onDone={() => setVerified(true)} />
        ) : (
          <EmailStep onSent={setEmail} />
        )}
      </div>
    </Screen>
  )
}
