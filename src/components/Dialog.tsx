import { useEffect, useRef, type ReactNode } from 'react'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

/**
 * A modal built on the native <dialog> element, so focus trapping, the backdrop
 * and Escape-to-close come from the browser. Dialogs are the only place shadows
 * are allowed (section 6).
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
        // Escape: close through React so the parent's state stays in step.
        event.preventDefault()
        onClose()
      }}
      onClose={onClose}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-md border border-line bg-surface p-5 text-ink shadow-lg"
    >
      {open && (
        <div className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 text-18 font-semibold tracking-tight">
            <span aria-hidden="true" className="h-4 w-0.5 rounded-full bg-accent" />
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  )
}
