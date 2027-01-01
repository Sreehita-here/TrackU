import { useEffect, useRef, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import { formatLongDay } from '../lib/dates'
import { errorText } from '../hooks/useHabits'
import { useOnline } from '../hooks/useOnline'
import { useTheme } from '../hooks/useTheme'
import { useToday } from '../hooks/useToday'
import {
  useAddTodo,
  useDeleteTodo,
  useEditTodo,
  useTodos,
  useToggleTodo,
  type Todo as TodoRow,
} from '../hooks/useTodos'

/**
 * The pinned sheet has a palette of its own so it reads as paper on both
 * themes: warm and creamy in the light theme, a soft charcoal in the dark one.
 * Its ink follows suit — dark on the cream sheet, light on the dark one.
 */
type PaperPalette = {
  sheet: string
  ink: string
  muted: string
  rule: string
  margin: string
  shadow: string
}

const PAPER: Record<'light' | 'dark', PaperPalette> = {
  light: {
    sheet: '#fbf8f0',
    ink: '#2b2a33',
    muted: '#807c8c',
    rule: 'rgba(96, 96, 138, 0.16)',
    margin: 'rgba(214, 92, 92, 0.5)',
    shadow: '0 20px 40px -20px rgba(0, 0, 0, 0.55), 0 1px 0 rgba(0, 0, 0, 0.08)',
  },
  dark: {
    sheet: '#1b1a21',
    ink: '#eceaf1',
    muted: '#9a97a8',
    rule: 'rgba(160, 160, 200, 0.14)',
    margin: 'rgba(255, 122, 89, 0.45)',
    shadow: '0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.04)',
  },
}

/** The tick shows in this colour on top of the accent fill, whatever the theme. */
const CHECK_ON_ACCENT = '#ffffff'

/** Pixels between ruled lines; every row is exactly this tall so text sits on a line. */
const RULE = 32
/** Where the red margin line runs, just right of the tick-off circles. */
const MARGIN_X = 38

const tickLabel = (todo: TodoRow) => `${todo.text}, ${todo.done ? 'done' : 'not done'}`

export default function Todo() {
  const today = useToday()
  const online = useOnline()
  const { resolved } = useTheme()
  const paper = PAPER[resolved]

  const todosQuery = useTodos(today)
  const addTodo = useAddTodo(today)
  const toggleTodo = useToggleTodo(today)
  const editTodo = useEditTodo(today)
  const deleteTodo = useDeleteTodo(today)

  const todos = todosQuery.data ?? []
  const doneCount = todos.filter((todo) => todo.done).length

  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const editInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editingId !== null) editInputRef.current?.focus()
  }, [editingId])

  const saveFailed =
    addTodo.isError || toggleTodo.isError || editTodo.isError || deleteTodo.isError

  if (todosQuery.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="To-do" />
        <p className="text-15 text-muted">Loading…</p>
      </div>
    )
  }

  if (todosQuery.isError && todosQuery.data === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="To-do" />
        <p className="text-15 text-ink">{errorText(todosQuery.error)}</p>
      </div>
    )
  }

  function submitDraft() {
    const text = draft.trim()
    if (text === '') return
    setDraft('')
    addTodo.mutate(text)
  }

  function startEdit(todo: TodoRow) {
    setEditingId(todo.id)
    setEditingText(todo.text)
  }

  function saveEdit() {
    if (editingId === null) return
    const id = editingId
    const text = editingText.trim()
    setEditingId(null)
    if (text === '') return
    if (text !== todos.find((todo) => todo.id === id)?.text) editTodo.mutate({ id, text })
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="To-do" />

      {!online && (
        <p className="rounded-md border border-line bg-surface px-3 py-2 text-13 text-muted">
          You are offline. Changes cannot be saved until you reconnect.
        </p>
      )}

      {/* The wall: the sheet is pinned in the middle. */}
      <div className="flex justify-center pt-4 pb-2">
        <div className="relative w-full max-w-2xl">
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-0 z-10 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent"
            style={{ boxShadow: '0 2px 6px rgba(0, 0, 0, 0.35)' }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
          </span>

          <div
            className="w-full overflow-hidden rounded-sm"
            style={{ backgroundColor: paper.sheet, boxShadow: paper.shadow }}
          >
            <header
              className="flex items-start justify-between gap-4 px-4 pt-5 pb-3"
              style={{ borderBottom: `1px solid ${paper.rule}` }}
            >
              <div>
                <h2 className="text-18 font-semibold tracking-tight" style={{ color: paper.ink }}>
                  Today
                </h2>
                <p className="text-13" style={{ color: paper.muted }}>
                  {formatLongDay(today)}
                </p>
              </div>
              <p
                className="shrink-0 tabular-nums"
                aria-label={`${doneCount} of ${todos.length} done`}
              >
                <span className="text-24 font-semibold text-accent">{doneCount}</span>
                <span className="text-15 text-accent opacity-60">/{todos.length}</span>
              </p>
            </header>

            <ul
              className="relative px-3"
              style={{
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${RULE - 1}px, ${paper.rule} ${RULE - 1}px, ${paper.rule} ${RULE}px)`,
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-px"
                style={{ left: MARGIN_X, backgroundColor: paper.margin }}
              />

              {todos.length === 0 && (
                <li className="flex h-8 items-center pl-8" style={{ color: paper.muted }}>
                  <span className="text-13">Nothing on the list yet.</span>
                </li>
              )}

              {todos.map((todo) => (
                <li key={todo.id} className="group flex h-8 items-center gap-3">
                  <button
                    type="button"
                    aria-pressed={todo.done}
                    aria-label={tickLabel(todo)}
                    disabled={!online}
                    onClick={() => toggleTodo.mutate({ id: todo.id, done: !todo.done })}
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors duration-150 disabled:opacity-40"
                    style={
                      todo.done
                        ? {
                            backgroundColor: 'var(--c-accent)',
                            borderColor: 'var(--c-accent)',
                            color: CHECK_ON_ACCENT,
                          }
                        : { borderColor: paper.muted, color: 'transparent' }
                    }
                  >
                    {todo.done && <Check aria-hidden="true" size={13} strokeWidth={3} />}
                  </button>

                  {editingId === todo.id ? (
                    <input
                      ref={editInputRef}
                      value={editingText}
                      maxLength={200}
                      onChange={(event) => setEditingText(event.target.value)}
                      onBlur={saveEdit}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') saveEdit()
                        if (event.key === 'Escape') setEditingId(null)
                      }}
                      className="min-w-0 flex-1 bg-transparent text-15 outline-none"
                      style={{ color: paper.ink }}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEdit(todo)}
                      title="Click to edit"
                      className="min-w-0 flex-1 truncate text-left text-15"
                      style={{
                        color: todo.done ? paper.muted : paper.ink,
                        textDecoration: todo.done ? 'line-through' : 'none',
                      }}
                    >
                      {todo.text}
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label={`Delete ${todo.text}`}
                    onClick={() => deleteTodo.mutate(todo.id)}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-md opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
                    style={{ color: paper.muted }}
                  >
                    <X aria-hidden="true" size={14} strokeWidth={2} />
                  </button>
                </li>
              ))}

              {/* The empty line at the bottom is where a new task is typed. */}
              <li className="flex h-8 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-dashed"
                  style={{ borderColor: paper.muted, color: paper.muted }}
                >
                  <Plus size={12} strokeWidth={2} />
                </span>
                <input
                  value={draft}
                  maxLength={200}
                  disabled={!online}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitDraft()
                  }}
                  placeholder="Add a task…"
                  className="min-w-0 flex-1 bg-transparent text-15 outline-none placeholder:opacity-50 disabled:opacity-50"
                  style={{ color: paper.ink }}
                />
              </li>
            </ul>
          </div>
        </div>
      </div>

      {saveFailed && (
        <p role="alert" className="text-13 text-accent">
          Could not save that change. Please try again.
        </p>
      )}
    </div>
  )
}
