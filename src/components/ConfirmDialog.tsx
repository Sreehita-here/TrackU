import { useEffect, useState } from 'react'
import Dialog from './Dialog'

type ConfirmDialogProps = {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  /** When set, the user must type this text exactly before confirming. */
  typeToConfirm?: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** A yes/no modal, with an optional "type the name" guard for permanent deletes. */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  typeToConfirm,
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState('')

  useEffect(() => {
    if (!open) setTyped('')
  }, [open])

  const canConfirm = typeToConfirm === undefined || typed.trim() === typeToConfirm

  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p className="text-15 text-muted">{message}</p>

      {typeToConfirm !== undefined && (
        <label className="flex flex-col gap-1.5 text-13 text-muted">
          Type <span className="font-medium text-ink">{typeToConfirm}</span> to confirm
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="rounded-md border border-line bg-canvas px-3 py-2 text-15 text-ink"
          />
        </label>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={!canConfirm || busy}
          className="rounded-md bg-accent px-3 py-1.5 text-13 font-medium text-canvas transition-opacity duration-150 disabled:opacity-50"
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
