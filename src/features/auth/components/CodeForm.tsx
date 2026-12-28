import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Field, Notice } from '@/ui'
import { verifyCode } from '../api'
import { authMessage } from '../messages'
import { codeSchema } from '../schemas'

/** Código del correo escrito en la app: en iPhone un enlace se abriría en Safari, con otro almacenamiento. */
export function CodeForm({ email, type, onDone }: { email: string; type: 'email' | 'recovery'; onDone: () => void }) {
  const [failure, setFailure] = useState('')
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  })
  const submit = handleSubmit(async ({ code }) => {
    setFailure('')
    try {
      await verifyCode(email, code, type)
      onDone()
    } catch (error) {
      setFailure(authMessage(error, 'code'))
    }
  })
  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
      <h2 className="text-xl font-semibold">Escribe el código</h2>
      <p className="text-muted">Si {email} es correcto, te llegará un correo con un código. Mira también en spam.</p>
      <Field
        label="Código"
        inputMode="numeric"
        autoComplete="one-time-code"
        error={formState.errors.code?.message}
        {...register('code')}
      />
      {failure && <Notice tone="error">{failure}</Notice>}
      <Button type="submit" block busy={formState.isSubmitting}>
        Continuar
      </Button>
    </form>
  )
}
