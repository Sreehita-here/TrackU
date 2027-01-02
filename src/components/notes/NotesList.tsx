import { CalendarDays, Search, X } from 'lucide-react'
import { formatDay } from '../../lib/dates'
import { matches, preview } from '../../lib/notes'
import type { Note } from '../../hooks/useNotes'

type NotesListProps = {
  notes: Note[]
  date: string
  today: string
  search: string
  onSearch: (value: string) => void
  onOpen: (date: string) => void
}

function snippet(body: string, needle: string): string {
  const text = needle.trim().toLowerCase()
  const lines = body.split('\n')
  const line =
    text === ''
      ? lines.find((part) => part.trim() !== '')
      : lines.find((part) => part.toLowerCase().includes(text))
  return preview(line ?? '')
}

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
    <section className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-line bg-surface p-4 elev-sm">
      <div className="relative flex items-center">
        <Search
          aria-hidden="true"
          size={15}
          strokeWidth={1.8}
          className="pointer-events-none absolute left-3.5 text-subtle"
        />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search notes…"
          aria-label="Search notes"
          className="w-full rounded-xl border border-line bg-canvas py-2.5 pr-9 pl-10 text-14 text-ink transition-colors focus:border-accent focus:outline-none"
        />
        {search !== '' && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onSearch('')}
            className="absolute right-2.5 grid h-6 w-6 place-items-center rounded-md text-subtle hover:bg-surface hover:text-ink"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="date"
          value={date}
          max={today}
          aria-label="Open another date"
          onChange={(event) => {
            if (event.target.value) onOpen(event.target.value)
          }}
          className="min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-13 text-ink transition-colors focus:border-accent focus:outline-none"
        />
        <button
          type="button"
          onClick={() => onOpen(today)}
          disabled={date === today}
          className="shrink-0 rounded-xl border border-line bg-canvas px-3 py-2 text-12 font-semibold text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
        >
          Today
        </button>
      </div>

      <p className="flex items-center gap-1.5 px-1 font-mono text-11 tracking-wider text-subtle uppercase">
        <CalendarDays aria-hidden="true" size={13} strokeWidth={1.8} />
        {showing.length > 0
          ? `${showing.length} ${showing.length === 1 ? 'entry' : 'entries'}`
          : search.trim() === ''
            ? 'No notes yet'
            : 'No matches'}
      </p>

      <ul className="thin-scroll flex max-h-[60vh] flex-col gap-1.5 overflow-y-auto pr-0.5">
        {showing.map((note) => {
          const active = note.date === date
          return (
            <li key={note.date}>
              <button
                type="button"
                aria-current={active}
                onClick={() => onOpen(note.date)}
                className={`flex w-full flex-col gap-1 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 ${
                  active
                    ? 'glow-soft border-accent/40 bg-accent/10'
                    : 'border-transparent hover:border-line hover:bg-canvas'
                }`}
              >
                <span
                  className={`font-mono text-12 font-semibold ${
                    active ? 'text-accent' : 'text-ink'
                  }`}
                >
                  {formatDay(note.date)}
                </span>
                <span className="truncate text-13 text-muted">
                  {snippet(note.body, search) || '—'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
