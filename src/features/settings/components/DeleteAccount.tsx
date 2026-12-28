import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { signOut } from '@/features/auth'
import { assertOnline } from '@/lib/queryClient'
import { Button, Field, FormError, Sheet } from '@/ui'
import { deleteAccount } from '../api'

const WORD = 'ELIMINAR'

export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const remove = useMutation({
    mutationFn: async () => {
      assertOnline()
      await deleteAccount()
      await signOut()
    },
  })
  return (
    <>
      <Button variant="danger" block onClick={() => setOpen(true)}>
        Eliminar cuenta
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Eliminar cuenta">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (text.trim() === WORD) remove.mutate()
          }}
        >
          <p>Se borran tu cuenta y todos tus datos: diario, alimentos, recetas y objetivos. No se pueden recuperar.</p>
          <Field
            label={`Escribe ${WORD} para confirmar`}
            autoComplete="off"
            autoCapitalize="characters"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <FormError error={remove.error} />
          <Button type="submit" variant="danger" block busy={remove.isPending} disabled={text.trim() !== WORD}>
            Eliminar mi cuenta para siempre
          </Button>
        </form>
      </Sheet>
    </>
  )
}
