import { useState, type ReactNode } from 'react'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Plus,
  Trash,
} from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import ConfirmDialog from '../components/ConfirmDialog'
import HabitDialog from '../components/habits/HabitDialog'
import CategoryDialog from '../components/habits/CategoryDialog'
import { formatDay } from '../lib/dates'
import { trackerName } from '../lib/ticks'
import type { Category, Habit } from '../lib/types'
import {
  errorText,
  useArchiveHabit,
  useCategories,
  useDeleteCategory,
  useDeleteHabit,
  useHabits,
  useReorderHabits,
  useRestoreHabit,
} from '../hooks/useHabits'

/** Group key for habits that have no category (or one that was deleted). */
const UNCATEGORISED = '__uncategorised__'

type Group = {
  key: string
  title: string
  category: Category | null
  habits: Habit[]
}

function IconButton({
  label,
  onClick,
  disabled = false,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-md p-1.5 text-muted transition-colors duration-150 hover:text-accent disabled:opacity-30"
    >
      {children}
    </button>
  )
}

export default function Habits() {
  const categoriesQuery = useCategories()
  const habitsQuery = useHabits()
  const reorder = useReorderHabits()
  const archive = useArchiveHabit()
  const restore = useRestoreHabit()
  const deleteHabit = useDeleteHabit()
  const deleteCategory = useDeleteCategory()

  const [habitDialog, setHabitDialog] = useState<{ open: boolean; habit: Habit | null }>({
    open: false,
    habit: null,
  })
  const [categoryDialog, setCategoryDialog] = useState<{ open: boolean; category: Category | null }>({
    open: false,
    category: null,
  })
  const [archiveTarget, setArchiveTarget] = useState<Habit | null>(null)
  const [restoreTarget, setRestoreTarget] = useState<Habit | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null)
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<Category | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')

  if (categoriesQuery.isPending || habitsQuery.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Habits" />
        <p className="text-15 text-muted">Loading…</p>
      </div>
    )
  }

  if (categoriesQuery.isError || habitsQuery.isError) {
    const error = habitsQuery.error ?? categoriesQuery.error
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Habits" />
        <p className="text-15 text-ink">{errorText(error)}</p>
        <button
          type="button"
          onClick={() => {
            void habitsQuery.refetch()
            void categoriesQuery.refetch()
          }}
          className="w-fit rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
        >
          Retry
        </button>
      </div>
    )
  }

  const categories = categoriesQuery.data ?? []
  const habits = habitsQuery.data ?? []
  // Sub-items are habits too, but they show under their parent, not as rows.
  const activeHabits = habits.filter(
    (habit) => habit.archived_on === null && habit.parent_id === null,
  )
  const archivedHabits = habits.filter((habit) => habit.archived_on !== null)
  const knownCategoryIds = new Set(categories.map((category) => category.id))
  const subItemsOf = (parentId: string) =>
    habits.filter((habit) => habit.parent_id === parentId && habit.archived_on === null)

  const groups: Group[] = [
    ...categories.map((category) => ({
      key: category.id,
      title: category.name,
      category,
      habits: activeHabits.filter((habit) => habit.category_id === category.id),
    })),
    {
      key: UNCATEGORISED,
      title: 'Uncategorised',
      category: null,
      habits: activeHabits.filter(
        (habit) => habit.category_id === null || !knownCategoryIds.has(habit.category_id),
      ),
    },
  ]

  function saveOrder(orderedIds: string[]) {
    reorder.mutate(orderedIds, { onError: (error) => setActionError(errorText(error)) })
  }

  function moveWithin(groupHabits: Habit[], habit: Habit, delta: number) {
    const ids = groupHabits.map((item) => item.id)
    const index = ids.indexOf(habit.id)
    const target = index + delta
    if (target < 0 || target >= ids.length) return
    const next = [...ids]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    saveOrder(next)
  }

  function dropOn(groupHabits: Habit[], targetId: string) {
    const draggedId = draggingId
    setDraggingId(null)
    if (!draggedId || draggedId === targetId) return
    const ids = groupHabits.map((item) => item.id)
    const from = ids.indexOf(draggedId)
    const to = ids.indexOf(targetId)
    if (from < 0 || to < 0) return
    const next = [...ids]
    next.splice(from, 1)
    next.splice(to, 0, draggedId)
    saveOrder(next)
  }

  function renderGroup(group: Group) {
    const canManage = group.category !== null
    return (
      <section key={group.key} className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-13 font-medium tracking-wider text-muted uppercase">
            <span aria-hidden="true" className="h-3.5 w-0.5 rounded-full bg-accent" />
            {group.title}
          </h2>
          {canManage && (
            <div className="flex gap-0.5">
              <IconButton
                label={`Rename ${group.title}`}
                onClick={() => setCategoryDialog({ open: true, category: group.category })}
              >
                <Pencil aria-hidden="true" size={16} strokeWidth={1.5} />
              </IconButton>
              <IconButton
                label={`Delete ${group.title}`}
                onClick={() => setDeleteCategoryTarget(group.category)}
              >
                <Trash aria-hidden="true" size={16} strokeWidth={1.5} />
              </IconButton>
            </div>
          )}
        </div>

        {group.habits.length === 0 ? (
          <p className="text-13 text-muted">No habits here yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {group.habits.map((habit, index) => {
              const subItems = subItemsOf(habit.id)
              return (
              <li
                key={habit.id}
                onDragOver={(event) => {
                  if (draggingId && group.habits.some((item) => item.id === draggingId)) {
                    event.preventDefault()
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault()
                  dropOn(group.habits, habit.id)
                }}
                className={[
                  'flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1.5 transition-colors duration-150 hover:border-accent/40',
                  draggingId === habit.id ? 'opacity-50' : '',
                ].join(' ')}
              >
                <span
                  draggable
                  onDragStart={() => setDraggingId(habit.id)}
                  onDragEnd={() => setDraggingId(null)}
                  className="shrink-0 cursor-grab text-muted"
                >
                  <GripVertical aria-hidden="true" size={16} strokeWidth={1.5} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-15 text-ink">{habit.name}</div>
                  <div className="text-13 text-muted">
                    Started {formatDay(habit.start_date)} · {trackerName(habit)}
                    {subItems.length > 0
                      ? ` · ${subItems.length} sub-item${subItems.length === 1 ? '' : 's'}`
                      : ''}
                  </div>
                  {subItems.length > 0 && (
                    <div className="truncate text-13 text-muted">
                      {subItems.map((item) => item.name).join(' · ')}
                    </div>
                  )}
                </div>

                <IconButton
                  label={`Move ${habit.name} up`}
                  disabled={index === 0}
                  onClick={() => moveWithin(group.habits, habit, -1)}
                >
                  <ArrowUp aria-hidden="true" size={16} strokeWidth={1.5} />
                </IconButton>
                <IconButton
                  label={`Move ${habit.name} down`}
                  disabled={index === group.habits.length - 1}
                  onClick={() => moveWithin(group.habits, habit, 1)}
                >
                  <ArrowDown aria-hidden="true" size={16} strokeWidth={1.5} />
                </IconButton>
                <IconButton
                  label={`Edit ${habit.name}`}
                  onClick={() => setHabitDialog({ open: true, habit })}
                >
                  <Pencil aria-hidden="true" size={16} strokeWidth={1.5} />
                </IconButton>
                <IconButton
                  label={`Archive ${habit.name}`}
                  onClick={() => setArchiveTarget(habit)}
                >
                  <Archive aria-hidden="true" size={16} strokeWidth={1.5} />
                </IconButton>
                <IconButton
                  label={`Delete ${habit.name}`}
                  onClick={() => setDeleteTarget(habit)}
                >
                  <Trash aria-hidden="true" size={16} strokeWidth={1.5} />
                </IconButton>
              </li>
              )
            })}
          </ul>
        )}
      </section>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Habits">
        <button
          type="button"
          onClick={() => setCategoryDialog({ open: true, category: null })}
          className="rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:border-accent hover:text-accent"
        >
          New category
        </button>
        <button
          type="button"
          onClick={() => setHabitDialog({ open: true, habit: null })}
          className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-13 font-medium text-canvas transition-opacity duration-150 hover:opacity-90"
        >
          <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
          Add habit
        </button>
      </PageHeader>

      {actionError && (
        <p role="alert" className="text-13 text-ink">
          {actionError}
        </p>
      )}

      {habits.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-md border border-line bg-surface p-6">
          <p className="text-15 text-muted">No habits yet. Add your first one to start ticking.</p>
          <button
            type="button"
            onClick={() => setHabitDialog({ open: true, habit: null })}
            className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-13 font-medium text-canvas transition-opacity duration-150 hover:opacity-90"
          >
            <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
            Add habit
          </button>
        </div>
      ) : (
        groups.map(renderGroup)
      )}

      {archivedHabits.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="flex items-center gap-2 text-13 font-medium tracking-wider text-muted uppercase">
            <span aria-hidden="true" className="h-3.5 w-0.5 rounded-full bg-accent" />
            Archived
          </h2>
          <ul className="flex flex-col gap-1.5">
            {archivedHabits.map((habit) => (
              <li
                key={habit.id}
                className="flex items-center gap-2 rounded-md border border-line bg-canvas px-3 py-2 transition-colors duration-150 hover:border-accent/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-15 text-ink">{habit.name}</div>
                  <div className="text-13 text-muted">
                    Archived {habit.archived_on ? formatDay(habit.archived_on) : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRestoreTarget(habit)}
                  className="rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
                >
                  Restore
                </button>
                <IconButton
                  label={`Delete ${habit.name} permanently`}
                  onClick={() => setDeleteTarget(habit)}
                >
                  <Trash aria-hidden="true" size={16} strokeWidth={1.5} />
                </IconButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      <HabitDialog
        open={habitDialog.open}
        habit={habitDialog.habit}
        onClose={() => setHabitDialog({ open: false, habit: null })}
      />
      <CategoryDialog
        open={categoryDialog.open}
        category={categoryDialog.category}
        onClose={() => setCategoryDialog({ open: false, category: null })}
      />

      <ConfirmDialog
        open={archiveTarget !== null}
        title="Archive habit"
        message="History is kept. It stops appearing from today."
        confirmLabel="Archive"
        busy={archive.isPending}
        onConfirm={() => {
          if (!archiveTarget) return
          archive.mutate(archiveTarget.id, {
            onSuccess: () => setArchiveTarget(null),
            onError: (error) => {
              setActionError(errorText(error))
              setArchiveTarget(null)
            },
          })
        }}
        onClose={() => setArchiveTarget(null)}
      />

      <ConfirmDialog
        open={restoreTarget !== null}
        title="Restore habit"
        message="Days while it was archived will count as missed."
        confirmLabel="Restore"
        busy={restore.isPending}
        onConfirm={() => {
          if (!restoreTarget) return
          restore.mutate(restoreTarget.id, {
            onSuccess: () => setRestoreTarget(null),
            onError: (error) => {
              setActionError(errorText(error))
              setRestoreTarget(null)
            },
          })
        }}
        onClose={() => setRestoreTarget(null)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete habit permanently"
        message="This erases the habit and all of its history. This cannot be undone."
        confirmLabel="Delete"
        typeToConfirm={deleteTarget?.name ?? ''}
        busy={deleteHabit.isPending}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteHabit.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (error) => {
              setActionError(errorText(error))
              setDeleteTarget(null)
            },
          })
        }}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={deleteCategoryTarget !== null}
        title="Delete category"
        message="Its habits stay, but move to Uncategorised."
        confirmLabel="Delete"
        busy={deleteCategory.isPending}
        onConfirm={() => {
          if (!deleteCategoryTarget) return
          deleteCategory.mutate(deleteCategoryTarget.id, {
            onSuccess: () => setDeleteCategoryTarget(null),
            onError: (error) => {
              setActionError(errorText(error))
              setDeleteCategoryTarget(null)
            },
          })
        }}
        onClose={() => setDeleteCategoryTarget(null)}
      />
    </div>
  )
}
