import { useEffect, useRef } from 'react'
import { formatLongDay } from '../../lib/dates'
import { NOTE_MAX } from '../../lib/notes'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

type NoteEditorProps = {
  date: string
  today: string
  body: string
  status: SaveStatus
  /** True while writing, false while reading the stored note. */
  editing: boolean
  /** True when a stored note exists for this date, so the button says Edit. */
  hasNote: boolean
  /** True when there is something to delete. */
  canDelete: boolean
  onChange: (body: string) => void
  onEdit: () => void
  onSave: () => void
  onDelete: () => void
}

/** "Saving…", "Saved" or "Not saved." (section 10). Save is the retry. */
function StatusLine({ status }: { status: SaveStatus }) {
  if (status === 'saving') return <span className="text-13 text-muted">Saving…</span>
  if (status === 'saved') return <span className="text-13 text-muted">Saved</span>
  if (status === 'error') return <span className="text-13 text-ink">Not saved.</span>
  return null
}

const PLAIN_BUTTON =
  'rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:border-accent hover:text-accent'

/**
 * One date's note: read-only until Edit is pressed, then a large writing area
 * with a Save button (section 10).
 */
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

  // The cursor waits at the end of the text, ready to type.
  useEffect(() => {
    if (!editing) return
    const area = ref.current
    if (!area) return
    area.focus()
    area.setSelectionRange(area.value.length, area.value.length)
  }, [editing])

  const saving = status === 'saving'

  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-15 font-medium text-ink">
          {date === today ? 'Today · ' : ''}
          {formatLongDay(date)}
        </h2>
        <StatusLine status={status} />
      </div>

      {editing ? (
        <textarea
          ref={ref}
          value={body}
          maxLength={NOTE_MAX}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`Note for ${formatLongDay(date)}`}
          placeholder="Write anything about this day…"
          className="min-h-[50vh] w-full resize-y rounded-md border border-line bg-canvas px-3 py-2.5 text-15 leading-relaxed text-ink"
        />
      ) : (
        <div className="min-h-[50vh] w-full whitespace-pre-wrap break-words rounded-md border border-line bg-canvas px-3 py-2.5 text-15 leading-relaxed text-ink">
          {body.trim() === '' ? (
            <span className="text-muted">No note for this day.</span>
          ) : (
            body
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-13 text-muted">{editing ? `${body.length} / ${NOTE_MAX}` : ''}</span>
        <div className="flex items-center gap-2">
          {canDelete && (
            <button type="button" onClick={onDelete} className={PLAIN_BUTTON}>
              Delete
            </button>
          )}
          {editing ? (
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="rounded-md bg-accent px-3 py-1.5 text-13 font-medium text-canvas transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          ) : (
            <button type="button" onClick={onEdit} className={PLAIN_BUTTON}>
              {hasNote ? 'Edit' : 'Write'}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
