import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Drawer } from 'vaul'
import { IconButton } from './Button'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

/** Panel inferior. Se cierra arrastrando, tocando fuera, con Escape o con el botón. */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Drawer.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-120 flex-col rounded-t-panel bg-bg outline-none"
        >
          <Drawer.Handle className="mt-2 shrink-0" />
          <div className="flex items-center justify-between gap-2 pl-4 pr-2">
            <Drawer.Title className="truncate py-2 text-xl font-semibold">{title}</Drawer.Title>
            <IconButton icon={X} label="Cerrar" onClick={onClose} className="text-muted" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
