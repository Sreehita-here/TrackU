import Dialog from '../Dialog'
import { formatLongDay } from '../../lib/dates'
import type { Note } from '../../hooks/useNotes'

type ConflictDialogProps = {
  open: boolean
  date: string
  theirs: Note | null
  mine: string
  busy?: boolean
  onKeepMine: () => void
  onKeepTheirs: () => void
  onClose: () => void
}

function Version({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="font-mono text-11 font-semibold tracking-[0.1em] text-subtle uppercase">
        {title}
      </p>
      <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-canvas p-3 text-13 leading-relaxed text-ink">
        {body.trim() === '' ? 'Empty' : body}
      </p>
    </div>
  )
}

export default function ConflictDialog({
  open,
  date,
  theirs,
  mine,
  busy = false,
  onKeepMine,
  onKeepTheirs,
  onClose,
}: ConflictDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title="This note changed elsewhere">
      <p className="text-14 leading-relaxed text-muted">
        <span className="font-mono text-ink">{formatLongDay(date)}</span> was updated on another
        device. Choose which version to keep.
      </p>

      <div className="grid gap-3 wide:grid-cols-2">
        <Version title="On this device" body={mine} />
        <Version
          title={theirs === null ? 'Deleted elsewhere' : 'From the other device'}
          body={theirs?.body ?? ''}
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-line bg-surface px-3.5 py-2 text-13 font-medium text-muted transition-colors hover:text-ink"
        >
          Decide later
        </button>
        <button
          type="button"
          onClick={onKeepTheirs}
          disabled={busy}
          className="rounded-xl border border-line bg-surface px-3.5 py-2 text-13 font-medium text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          Keep theirs
        </button>
        <button
          type="button"
          onClick={onKeepMine}
          disabled={busy}
          className="rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Keep mine'}
        </button>
      </div>
    </Dialog>
  )
}
