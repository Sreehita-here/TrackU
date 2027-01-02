import { useEffect, useState } from 'react'
import Dialog from './Dialog'
import { HoldToConfirmButton } from './ui/MotionPrimitives'

type ConfirmDialogProps = {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  /** When set, the user must type this text exactly before confirming. */
  typeToConfirm?: string
  /** Enable hold-to-confirm gesture for deliberate destructive actions without text typing. */
  holdToConfirm?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** A yes/no modal with optional type-to-confirm or hold-to-confirm guards. */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  typeToConfirm,
  holdToConfirm = false,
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
      <p className="text-14 leading-relaxed text-muted">{message}</p>

      {typeToConfirm !== undefined && (
        <label className="flex flex-col gap-2 text-13 text-muted">
          <span>
            Type <span className="font-mono font-semibold text-ink">{typeToConfirm}</span> to confirm
          </span>
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={typeToConfirm}
            className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-14 text-ink transition-colors duration-150 focus:border-accent focus:outline-none"
          />
        </label>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-line bg-surface px-4 py-2 text-13 font-medium text-muted transition-colors duration-150 hover:text-ink"
        >
          Cancel
        </button>
        {holdToConfirm && typeToConfirm === undefined ? (
          <HoldToConfirmButton
            label={`Hold to ${confirmLabel.toLowerCase()}`}
            holdingLabel={busy ? 'Working…' : 'Keep holding…'}
            disabled={busy}
            onConfirm={onConfirm}
          />
        ) : (
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canConfirm || busy}
            className="rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-45"
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        )}
      </div>
    </Dialog>
  )
}
