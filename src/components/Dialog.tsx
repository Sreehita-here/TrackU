import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

/**
 * Refined native <dialog> modal with glass backdrop, smooth entrance animation,
 * and keyboard/Escape accessibility built right into the browser.
 */
export default function Dialog({ open, onClose, title, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={onClose}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-line bg-surface-elevated p-6 text-ink elev-lg"
    >
      {open && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2.5 font-display text-18 font-bold tracking-tight">
              <span aria-hidden="true" className="h-4 w-1 rounded-full bg-accent" />
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink"
            >
              <X aria-hidden="true" size={16} strokeWidth={2} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
