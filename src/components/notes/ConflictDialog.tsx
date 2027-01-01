import Dialog from '../Dialog'
import { formatLongDay } from '../../lib/dates'
import type { Note } from '../../hooks/useNotes'

type ConflictDialogProps = {
  open: boolean
  date: string
  /** What the database holds now, or null when it was deleted elsewhere. */
  theirs: Note | null
  /** What is typed on this device right now. */
  mine: string
  busy?: boolean
  onKeepMine: () => void
  onKeepTheirs: () => void
  /** Closed without choosing; the text stays on this device as a draft. */
  onClose: () => void
}

function Version({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="text-13 font-medium text-ink">{title}</p>
      <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-line bg-canvas p-3 text-13 leading-relaxed text-muted">
        {body.trim() === '' ? 'Empty' : body}
      </p>
    </div>
  )
}

/**
 * Shown when the note on screen no longer matches the database, so the user
 * picks which version to keep and nothing is overwritten silently (section 10).
 */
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
      <p className="text-15 text-muted">
        {formatLongDay(date)} was changed on another device. Choose the version to keep.
      </p>

      <div className="grid gap-3 wide:grid-cols-2">
        <Version title="On this device" body={mine} />
        <Version title={theirs === null ? 'Deleted elsewhere' : 'From the other device'} body={theirs?.body ?? ''} />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
        >
          Decide later
        </button>
        <button
          type="button"
          onClick={onKeepTheirs}
          disabled={busy}
          className="rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink disabled:opacity-50"
        >
          Keep theirs
        </button>
        <button
          type="button"
          onClick={onKeepMine}
          disabled={busy}
          className="rounded-md bg-accent px-3 py-1.5 text-13 font-medium text-canvas transition-opacity duration-150 disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Keep mine'}
        </button>
      </div>
    </Dialog>
  )
}
