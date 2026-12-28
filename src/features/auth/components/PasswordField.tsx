import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { Field, IconButton } from '@/ui'

export function PasswordField(props: ComponentProps<typeof Field>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Field {...props} type={visible ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} />
      <IconButton
        icon={visible ? EyeOff : Eye}
        label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
        className="absolute right-0.5 top-[25px] text-muted"
      />
    </div>
  )
}
