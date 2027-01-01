import { CalendarDays, Search } from 'lucide-react'
import { formatDay } from '../../lib/dates'
import { matches, preview } from '../../lib/notes'
import type { Note } from '../../hooks/useNotes'

type NotesListProps = {
  notes: Note[]
  /** The date being written, highlighted in the list. */
  date: string
  today: string
  search: string
  onSearch: (value: string) => void
  onOpen: (date: string) => void
}

/** The line the search matched, shortened; the first line when not searching. */
function snippet(body: string, needle: string): string {
  const text = needle.trim().toLowerCase()
  const lines = body.split('\n')
  const line =
    text === ''
      ? lines.find((part) => part.trim() !== '')
      : lines.find((part) => part.toLowerCase().includes(text))
  return preview(line ?? '')
}

/**
 * The left list of dates that have notes, newest first, each with its first
 * line as a preview (section 10). Search filters it and the date picker opens
 * any past or present date, even one without a note yet.
 */
export default function NotesList({
  notes,
  date,
  today,
  search,
  onSearch,
  onOpen,
}: NotesListProps) {
  const showing = notes.filter((note) => matches(note.body, search))

  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-md border border-line bg-surface p-4">
      <label className="relative flex items-center">
        <Search
          aria-hidden="true"
          size={15}
          strokeWidth={1.5}
          className="pointer-events-none absolute left-3 text-muted"
        />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search notes"
          aria-label="Search notes"
          className="w-full rounded-md border border-line bg-canvas py-2 pl-9 pr-3 text-15 text-ink"
        />
      </label>

      <div className="flex items-center gap-2">
        <input
          type="date"
          value={date}
          max={today}
          aria-label="Open another date"
          onChange={(event) => {
            if (event.target.value) onOpen(event.target.value)
          }}
          className="min-w-0 flex-1 rounded-md border border-line bg-canvas px-3 py-2 text-15 text-ink"
        />
        <button
          type="button"
          onClick={() => onOpen(today)}
          disabled={date === today}
          className="shrink-0 rounded-md border border-line px-3 py-2 text-13 text-muted transition-colors duration-150 hover:border-accent hover:text-accent disabled:opacity-40"
        >
          Today
        </button>
      </div>

      <p className="flex items-center gap-1.5 text-13 text-muted">
        <CalendarDays aria-hidden="true" size={14} strokeWidth={1.5} />
        {showing.length > 0
          ? `${showing.length} ${showing.length === 1 ? 'note' : 'notes'}`
          : search.trim() === ''
            ? 'No notes yet'
            : 'Nothing matches'}
      </p>

      <ul className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto">
        {showing.map((note) => (
          <li key={note.date}>
            <button
              type="button"
              aria-current={note.date === date}
              onClick={() => onOpen(note.date)}
              className={`flex w-full flex-col gap-0.5 rounded-md border px-3 py-2 text-left transition-colors duration-150 ${
                note.date === date
                  ? 'glow-soft border-accent bg-accent/5'
                  : 'border-transparent hover:bg-canvas'
              }`}
            >
              <span className="text-13 font-medium text-ink">{formatDay(note.date)}</span>
              <span className="truncate text-13 text-muted">
                {snippet(note.body, search) || '—'}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
