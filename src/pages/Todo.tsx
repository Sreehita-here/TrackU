import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Plus, WifiOff, X } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import { ListSkeleton } from '../components/ui/Skeleton'
import { EASE_OUT_EXPO, SPRING_SNAPPY, TiltCard } from '../components/ui/MotionPrimitives'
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
    sheet: '#fbf9f3',
    ink: '#212026',
    muted: '#7a7682',
    rule: 'rgba(110, 104, 130, 0.14)',
    margin: 'rgba(196, 74, 50, 0.42)',
    shadow:
      '0 28px 60px -22px rgba(23, 22, 26, 0.24), 0 4px 12px -4px rgba(23, 22, 26, 0.08), inset 0 1px 0 rgba(255,255,255,0.9)',
  },
  dark: {
    sheet: '#18181f',
    ink: '#f0eef4',
    muted: '#8f8c9c',
    rule: 'rgba(165, 162, 195, 0.12)',
    margin: 'rgba(255, 130, 97, 0.4)',
    shadow:
      '0 30px 64px -22px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06), inset 0 1px 0 rgba(255,255,255,0.04)',
  },
}

const RULE = 38
const MARGIN_X = 48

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
  const progress = todos.length === 0 ? 0 : Math.round((doneCount / todos.length) * 100)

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
        <div className="mx-auto w-full max-w-2xl">
          <ListSkeleton rows={5} />
        </div>
      </div>
    )
  }

  if (todosQuery.isError && todosQuery.data === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="To-do" />
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-14 text-ink">
          {errorText(todosQuery.error)}
        </p>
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
    <div className="flex flex-col gap-6">
      <PageHeader title="To-do" />

      {!online && (
        <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-2.5 text-13 text-muted elev-xs">
          <WifiOff aria-hidden="true" size={15} strokeWidth={1.8} className="text-accent" />
          You are offline. Changes cannot be saved until you reconnect.
        </div>
      )}

      {/* Editorial pinned stationery sheet */}
      <div className="flex justify-center pt-5 pb-4">
        <TiltCard intensity={2.2} spotlight={false} className="relative w-full max-w-2xl">
          {/* Brass/terracotta pushpin */}
          <span
            aria-hidden="true"
            className="glow absolute top-0 left-1/2 z-20 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent"
            style={{ boxShadow: '0 4px 10px rgba(0, 0, 0, 0.32)' }}
          >
            <span className="h-2 w-2 rounded-full bg-white/75" />
          </span>

          <div
            className="paper-grain w-full overflow-hidden rounded-2xl"
            style={{ backgroundColor: paper.sheet, boxShadow: paper.shadow }}
          >
            <header
              className="flex items-start justify-between gap-4 px-6 pt-7 pb-4"
              style={{ borderBottom: `1px solid ${paper.rule}` }}
            >
              <div>
                <h2
                  className="font-display text-20 font-bold tracking-tight"
                  style={{ color: paper.ink }}
                >
                  Today&apos;s Sheet
                </h2>
                <p className="mt-0.5 font-mono text-12" style={{ color: paper.muted }}>
                  {formatLongDay(today)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <p
                  className="shrink-0 font-mono"
                  aria-label={`${doneCount} of ${todos.length} done`}
                >
                  <span className="text-24 font-bold text-accent">{doneCount}</span>
                  <span className="text-15 text-accent opacity-55">/{todos.length}</span>
                </p>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <motion.div
                    className="h-full rounded-full bg-accent"
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                  />
                </div>
              </div>
            </header>

            <ul
              className="relative px-4"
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
                <li
                  className="flex items-center pl-11 font-mono text-12"
                  style={{ height: RULE, color: paper.muted }}
                >
                  A fresh sheet. Write your first task below.
                </li>
              )}

              <AnimatePresence initial={false}>
                {todos.map((todo) => (
                  <motion.li
                    key={todo.id}
                    layout
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="group flex items-center gap-4"
                    style={{ height: RULE }}
                  >
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.82 }}
                      transition={SPRING_SNAPPY}
                      aria-pressed={todo.done}
                      aria-label={tickLabel(todo)}
                      disabled={!online}
                      onClick={() => toggleTodo.mutate({ id: todo.id, done: !todo.done })}
                      className="relative z-10 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors duration-150 disabled:opacity-40"
                      style={
                        todo.done
                          ? {
                              backgroundColor: 'var(--c-accent)',
                              borderColor: 'var(--c-accent)',
                              color: '#ffffff',
                            }
                          : { borderColor: paper.muted, color: 'transparent' }
                      }
                    >
                      {todo.done && <Check aria-hidden="true" size={12} strokeWidth={3} />}
                    </motion.button>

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
                        className="min-w-0 flex-1 bg-transparent pl-2 text-15 outline-none"
                        style={{ color: paper.ink }}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(todo)}
                        title="Click to edit"
                        className="relative min-w-0 flex-1 truncate pl-2 text-left text-15 transition-colors duration-200"
                        style={{
                          color: todo.done ? paper.muted : paper.ink,
                        }}
                      >
                        <span className="relative inline-block max-w-full truncate">
                          {todo.text}
                          <motion.span
                            aria-hidden="true"
                            initial={false}
                            animate={{ scaleX: todo.done ? 1 : 0 }}
                            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                            style={{ transformOrigin: 'left center', backgroundColor: paper.muted }}
                            className="pointer-events-none absolute top-1/2 right-0 left-0 h-[1.5px] -translate-y-1/2"
                          />
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label={`Delete ${todo.text}`}
                      onClick={() => deleteTodo.mutate(todo.id)}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg opacity-0 transition-all duration-150 group-hover:opacity-100 hover:bg-black/5 focus-visible:opacity-100 dark:hover:bg-white/10"
                      style={{ color: paper.muted }}
                    >
                      <X aria-hidden="true" size={14} strokeWidth={2} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>

              {/* Inline creation line */}
              <li className="flex items-center gap-4" style={{ height: RULE }}>
                <span
                  aria-hidden="true"
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-dashed"
                  style={{ borderColor: paper.muted, color: paper.muted }}
                >
                  <Plus size={12} strokeWidth={2.2} />
                </span>
                <input
                  value={draft}
                  maxLength={200}
                  disabled={!online}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitDraft()
                  }}
                  placeholder="Write a task and press Enter…"
                  className="min-w-0 flex-1 bg-transparent pl-2 text-15 outline-none placeholder:opacity-50 disabled:opacity-50"
                  style={{ color: paper.ink }}
                />
              </li>
              <li aria-hidden="true" style={{ height: RULE * 0.7 }} />
            </ul>
          </div>
        </TiltCard>
      </div>

      {saveFailed && (
        <p role="alert" className="text-center text-13 font-medium text-danger">
          Could not save that change. Please try again.
        </p>
      )}
    </div>
  )
}
