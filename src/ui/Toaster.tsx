import { animate } from 'motion/mini'
import { dismissToast, useToast } from './toast'

function rise(element: HTMLElement | null) {
  if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  animate(element, { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0)'] }, { duration: 0.2 })
}

export function Toaster() {
  const toast = useToast()
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-60 mx-auto flex max-w-120 justify-center px-4"
    >
      {toast && (
        <div
          key={toast.id}
          ref={rise}
          className="pointer-events-auto flex min-h-12 items-center gap-2 rounded-control bg-text py-1 pl-4 pr-1 text-bg"
        >
          <span className="py-2 pr-3 text-sm">{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              className="min-h-11 rounded-control px-3 font-semibold underline underline-offset-4"
              onClick={() => {
                // Antes de actuar: la acción puede enseñar otro aviso
                dismissToast()
                toast.action?.run()
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
