import { useState, type ReactNode } from 'react'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  FolderPlus,
  GripVertical,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Trash,
} from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import ConfirmDialog from '../components/ConfirmDialog'
import HabitDialog from '../components/habits/HabitDialog'
import CategoryDialog from '../components/habits/CategoryDialog'
import EmptyState from '../components/ui/EmptyState'
import { MagneticButton, RevealItem } from '../components/ui/MotionPrimitives'
import { ListSkeleton } from '../components/ui/Skeleton'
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
  danger = false,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors duration-150 disabled:opacity-30 ${
        danger
          ? 'hover:bg-danger/10 hover:text-danger'
          : 'hover:bg-canvas hover:text-accent'
      }`}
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
        <ListSkeleton rows={6} />
      </div>
    )
  }

  if (categoriesQuery.isError || habitsQuery.isError) {
    const error = habitsQuery.error ?? categoriesQuery.error
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="Habits" />
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-5">
          <p className="text-14 text-ink">{errorText(error)}</p>
          <button
            type="button"
            onClick={() => {
              void habitsQuery.refetch()
              void categoriesQuery.refetch()
            }}
            className="rounded-xl border border-line bg-surface px-4 py-2 text-13 font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const categories = categoriesQuery.data ?? []
  const habits = habitsQuery.data ?? []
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

  function renderGroup(group: Group, groupIdx: number) {
    const canManage = group.category !== null
    return (
      <RevealItem key={group.key} index={groupIdx}>
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="flex items-center gap-2 font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase">
              <span aria-hidden="true" className="h-2.5 w-1 rounded-full bg-accent" />
              {group.title}
              <span className="text-subtle/70">({group.habits.length})</span>
            </h2>
            {canManage && (
              <div className="flex gap-0.5">
                <IconButton
                  label={`Rename ${group.title}`}
                  onClick={() => setCategoryDialog({ open: true, category: group.category })}
                >
                  <Pencil aria-hidden="true" size={14} strokeWidth={1.8} />
                </IconButton>
                <IconButton
                  label={`Delete ${group.title}`}
                  danger
                  onClick={() => setDeleteCategoryTarget(group.category)}
                >
                  <Trash aria-hidden="true" size={14} strokeWidth={1.8} />
                </IconButton>
              </div>
            )}
          </div>

          {group.habits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface/50 px-4 py-4 font-mono text-12 text-subtle">
              No habits in this group yet.
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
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
                      'group flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-3 transition-all duration-150 hover:border-accent/40 elev-xs wide:flex-nowrap',
                      draggingId === habit.id ? 'scale-[0.99] opacity-50' : '',
                    ].join(' ')}
                  >
                    <span
                      draggable
                      onDragStart={() => setDraggingId(habit.id)}
                      onDragEnd={() => setDraggingId(null)}
                      title="Drag to reorder"
                      className="shrink-0 cursor-grab text-subtle hover:text-ink active:cursor-grabbing"
                    >
                      <GripVertical aria-hidden="true" size={16} strokeWidth={1.8} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-display text-15 font-semibold text-ink">
                          {habit.name}
                        </span>
                        <span className="rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent uppercase">
                          {trackerName(habit)}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-12 text-muted">
                        Started {formatDay(habit.start_date)}
                        {subItems.length > 0 && (
                          <span>
                            {' '}
                            · {subItems.length} sub-item{subItems.length === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      {subItems.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {subItems.map((item) => (
                            <span
                              key={item.id}
                              className="rounded-md border border-line bg-canvas px-2 py-0.5 text-12 text-muted"
                            >
                              {item.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <IconButton
                        label={`Move ${habit.name} up`}
                        disabled={index === 0}
                        onClick={() => moveWithin(group.habits, habit, -1)}
                      >
                        <ArrowUp aria-hidden="true" size={15} strokeWidth={1.8} />
                      </IconButton>
                      <IconButton
                        label={`Move ${habit.name} down`}
                        disabled={index === group.habits.length - 1}
                        onClick={() => moveWithin(group.habits, habit, 1)}
                      >
                        <ArrowDown aria-hidden="true" size={15} strokeWidth={1.8} />
                      </IconButton>
                      <IconButton
                        label={`Edit ${habit.name}`}
                        onClick={() => setHabitDialog({ open: true, habit })}
                      >
                        <Pencil aria-hidden="true" size={15} strokeWidth={1.8} />
                      </IconButton>
                      <IconButton
                        label={`Archive ${habit.name}`}
                        onClick={() => setArchiveTarget(habit)}
                      >
                        <Archive aria-hidden="true" size={15} strokeWidth={1.8} />
                      </IconButton>
                      <IconButton
                        label={`Delete ${habit.name}`}
                        danger
                        onClick={() => setDeleteTarget(habit)}
                      >
                        <Trash aria-hidden="true" size={15} strokeWidth={1.8} />
                      </IconButton>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </RevealItem>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Habits">
        <button
          type="button"
          onClick={() => setCategoryDialog({ open: true, category: null })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-13 font-medium text-muted transition-colors duration-150 hover:border-accent/40 hover:text-accent elev-xs"
        >
          <FolderPlus aria-hidden="true" size={15} strokeWidth={1.8} />
          New category
        </button>
        <MagneticButton
          type="button"
          onClick={() => setHabitDialog({ open: true, habit: null })}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity duration-150 hover:opacity-90 elev-sm"
        >
          <Plus aria-hidden="true" size={16} strokeWidth={2.2} />
          Add habit
        </MagneticButton>
      </PageHeader>

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-13 text-danger"
        >
          {actionError}
        </p>
      )}

      {habits.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No habits yet"
          description="Create your first habit, group it into a category, and track daily, weekly, monthly, or custom rhythms."
          action={
            <button
              type="button"
              onClick={() => setHabitDialog({ open: true, habit: null })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity hover:opacity-90"
            >
              <Plus aria-hidden="true" size={16} strokeWidth={2.2} />
              Add habit
            </button>
          }
        />
      ) : (
        groups.map((group, idx) => renderGroup(group, idx))
      )}

      {archivedHabits.length > 0 && (
        <section className="flex flex-col gap-2.5 pt-2">
          <h2 className="flex items-center gap-2 px-1 font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase">
            <span aria-hidden="true" className="h-2.5 w-1 rounded-full bg-subtle" />
            Archived ({archivedHabits.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {archivedHabits.map((habit) => (
              <li
                key={habit.id}
                className="flex items-center gap-3 rounded-2xl border border-line bg-surface-subtle px-4 py-3 transition-colors hover:border-line-strong"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-14 font-medium text-ink">{habit.name}</div>
                  <div className="font-mono text-12 text-subtle">
                    Archived {habit.archived_on ? formatDay(habit.archived_on) : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRestoreTarget(habit)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-12 font-semibold text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  <RotateCcw aria-hidden="true" size={13} />
                  Restore
                </button>
                <IconButton
                  label={`Delete ${habit.name} permanently`}
                  danger
                  onClick={() => setDeleteTarget(habit)}
                >
                  <Trash aria-hidden="true" size={15} strokeWidth={1.8} />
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
        holdToConfirm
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
        holdToConfirm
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
