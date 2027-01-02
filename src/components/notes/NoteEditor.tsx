import { useEffect, useRef } from 'react'
import { Check, Loader2, PenLine, Trash2 } from 'lucide-react'
import { formatLongDay } from '../../lib/dates'
import { NOTE_MAX } from '../../lib/notes'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

type NoteEditorProps = {
  date: string
  today: string
  body: string
  status: SaveStatus
  editing: boolean
  hasNote: boolean
  canDelete: boolean
  onChange: (body: string) => void
  onEdit: () => void
  onSave: () => void
  onDelete: () => void
}

function StatusPill({ status }: { status: SaveStatus }) {
  if (status === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 font-mono text-11 text-muted">
        <Loader2 size={11} className="animate-spin" />
        Saving…
      </span>
    )
  }
  if (status === 'saved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 font-mono text-11 font-medium text-accent">
        <Check size={11} strokeWidth={2.5} />
        Saved
      </span>
    )
  }
  if (status === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger/10 px-2.5 py-1 font-mono text-11 font-medium text-danger">
        Draft kept locally
      </span>
    )
  }
  return null
}

export default function NoteEditor({
  date,
  today,
  body,
  status,
  editing,
  hasNote,
  canDelete,
  onChange,
  onEdit,
  onSave,
  onDelete,
}: NoteEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!editing) return
    const area = ref.current
    if (!area) return
    area.focus()
    area.setSelectionRange(area.value.length, area.value.length)
  }, [editing])

  const saving = status === 'saving'

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 elev-sm wide:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
        <div className="flex flex-col">
          <span className="font-mono text-11 tracking-[0.12em] text-subtle uppercase">
            {date === today ? 'Today’s Entry' : 'Journal Entry'}
          </span>
          <h2 className="font-display text-18 font-bold tracking-tight text-ink">
            {formatLongDay(date)}
          </h2>
        </div>
        <StatusPill status={status} />
      </div>

      {editing ? (
        <textarea
          ref={ref}
          value={body}
          maxLength={NOTE_MAX}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`Note for ${formatLongDay(date)}`}
          placeholder="Write anything about this day…"
          className="thin-scroll min-h-[52vh] w-full resize-y rounded-xl border border-line bg-canvas px-4 py-3.5 text-15 leading-relaxed text-ink transition-colors focus:border-accent focus:outline-none"
        />
      ) : (
        <div className="min-h-[52vh] w-full whitespace-pre-wrap break-words rounded-xl border border-line bg-surface-subtle px-4 py-3.5 text-15 leading-relaxed text-ink">
          {body.trim() === '' ? (
            <span className="font-mono text-13 text-subtle">No note recorded for this day.</span>
          ) : (
            body
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="font-mono text-11 text-subtle">
          {editing ? `${body.length} / ${NOTE_MAX} characters` : ''}
        </span>
        <div className="flex items-center gap-2">
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-13 font-medium text-muted transition-colors hover:border-danger/40 hover:text-danger"
            >
              <Trash2 size={14} />
              Delete
            </button>
          )}
          {editing ? (
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save note'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2 text-13 font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <PenLine size={14} />
              {hasNote ? 'Edit' : 'Write'}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
