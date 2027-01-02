import { useEffect, useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import Dialog from '../Dialog'
import { todayISO } from '../../lib/dates'
import type { Habit, TrackerType } from '../../lib/types'
import {
  errorText,
  isDuplicate,
  useCategories,
  useCreateCategory,
  useCreateHabit,
  useEarliestTickDate,
  useHabits,
  useUpdateHabit,
  type SubItemInput,
} from '../../hooks/useHabits'

const NEW_CATEGORY = '__new__'

const INPUT_CLASS =
  'rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-14 text-ink transition-colors duration-150 focus:border-accent focus:outline-none disabled:opacity-50'

type HabitDialogProps = {
  open: boolean
  habit: Habit | null
  onClose: () => void
}

export default function HabitDialog({ open, habit, onClose }: HabitDialogProps) {
  const { data: categories } = useCategories()
  const { data: habits } = useHabits()
  const earliest = useEarliestTickDate(habit?.id ?? null)
  const createHabit = useCreateHabit()
  const updateHabit = useUpdateHabit()
  const createCategory = useCreateCategory()

  const today = todayISO()
  const [name, setName] = useState('')
  const [categoryValue, setCategoryValue] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [trackerType, setTrackerType] = useState<TrackerType>('daily')
  const [intervalDays, setIntervalDays] = useState('2')
  const [subItems, setSubItems] = useState<SubItemInput[]>([])
  const [message, setMessage] = useState('')

  const savedSubItems = (habits ?? [])
    .filter((item) => item.parent_id === habit?.id && item.archived_on === null)
    .sort((a, b) => a.sort_order - b.sort_order)
  const lockedToDaily = savedSubItems.length > 0

  useEffect(() => {
    if (!open) return
    setName(habit?.name ?? '')
    setCategoryValue(habit?.category_id ?? '')
    setNewCategoryName('')
    setStartDate(habit?.start_date ?? today)
    setTrackerType(habit?.tracker_type ?? 'daily')
    setIntervalDays(habit?.tracker_type === 'custom' ? String(habit.tracker_interval_days) : '2')
    setSubItems(
      (habits ?? [])
        .filter((item) => item.parent_id === habit?.id && item.archived_on === null)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((item) => ({ id: item.id, name: item.name })),
    )
    setMessage('')
  }, [open, habit, today])

  const earliestTick = earliest.data ?? null
  const maxDate = earliestTick !== null && earliestTick < today ? earliestTick : today
  const busy = createHabit.isPending || updateHabit.isPending || createCategory.isPending
  const ready = habit === null || !earliest.isPending

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()

    if (!trimmed) {
      setMessage('Enter a name.')
      return
    }
    if (trimmed.length > 60) {
      setMessage('Names can be up to 60 characters.')
      return
    }
    if (startDate > today) {
      setMessage("The start date can't be in the future.")
      return
    }
    if (earliestTick !== null && startDate > earliestTick) {
      setMessage(`The start date can't be after the first tick (${earliestTick}).`)
      return
    }

    const customDays = Number(intervalDays)
    if (
      trackerType === 'custom' &&
      (!Number.isInteger(customDays) || customDays < 1 || customDays > 365)
    ) {
      setMessage('Enter a whole number of days between 1 and 365.')
      return
    }

    const takenNames = (habits ?? [])
      .filter(
        (item) =>
          item.archived_on === null && item.parent_id === null && item.id !== habit?.id,
      )
      .map((item) => item.name.trim().toLowerCase())
    if (takenNames.includes(trimmed.toLowerCase())) {
      setMessage('A habit with that name already exists.')
      return
    }

    let categoryId: string | null = categoryValue === '' ? null : categoryValue
    if (categoryId === NEW_CATEGORY) {
      const categoryName = newCategoryName.trim()
      if (!categoryName) {
        setMessage('Enter a category name.')
        return
      }
      const takenCategories = (categories ?? []).map((item) => item.name.trim().toLowerCase())
      if (takenCategories.includes(categoryName.toLowerCase())) {
        setMessage('A category with that name already exists.')
        return
      }
      try {
        categoryId = await createCategory.mutateAsync(categoryName)
      } catch (error) {
        setMessage(
          isDuplicate(error) ? 'A category with that name already exists.' : errorText(error),
        )
        return
      }
    }

    const keptSubItems = subItems.map((item) => ({ id: item.id, name: item.name.trim() }))
    const wantedSubItems = keptSubItems.filter((item) => item.id !== null || item.name !== '')
    if (trackerType === 'daily') {
      if (wantedSubItems.some((item) => item.name.length === 0)) {
        setMessage("Sub-item names can't be empty.")
        return
      }
      if (wantedSubItems.some((item) => item.name.length > 60)) {
        setMessage('Sub-item names can be up to 60 characters.')
        return
      }
      const subNames = wantedSubItems.map((item) => item.name.toLowerCase())
      if (new Set(subNames).size !== subNames.length) {
        setMessage('Sub-item names must be different from each other.')
        return
      }
    }

    const input = {
      name: trimmed,
      categoryId,
      startDate,
      trackerType,
      trackerIntervalDays: trackerType === 'custom' ? customDays : 1,
      subItems: trackerType === 'daily' ? wantedSubItems : [],
    }

    try {
      if (habit) {
        await updateHabit.mutateAsync({ id: habit.id, input })
      } else {
        await createHabit.mutateAsync(input)
      }
      onClose()
    } catch (error) {
      setMessage(
        isDuplicate(error) ? 'A habit with that name already exists.' : errorText(error),
      )
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={habit ? 'Edit habit' : 'Add habit'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-13 font-medium text-muted">
          Name
          <input
            autoFocus
            value={name}
            maxLength={60}
            placeholder="e.g. Morning run"
            onChange={(event) => setName(event.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <div className="grid gap-3 wide:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-13 font-medium text-muted">
            Category
            <select
              value={categoryValue}
              onChange={(event) => setCategoryValue(event.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">No category</option>
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
              <option value={NEW_CATEGORY}>New category…</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-13 font-medium text-muted">
            Start date
            <input
              type="date"
              value={startDate}
              max={maxDate}
              onChange={(event) => setStartDate(event.target.value)}
              className={`${INPUT_CLASS} font-mono`}
            />
          </label>
        </div>

        {categoryValue === NEW_CATEGORY && (
          <label className="flex flex-col gap-1.5 text-13 font-medium text-muted">
            New category name
            <input
              value={newCategoryName}
              maxLength={30}
              onChange={(event) => setNewCategoryName(event.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        )}

        <label className="flex flex-col gap-1.5 text-13 font-medium text-muted">
          Tracker cadence
          <select
            value={trackerType}
            disabled={lockedToDaily}
            onChange={(event) => setTrackerType(event.target.value as TrackerType)}
            className={INPUT_CLASS}
          >
            <option value="daily">Daily — one box per day</option>
            <option value="weekly">Weekly — one box per week</option>
            <option value="monthly">Monthly — one box per month</option>
            <option value="custom">Custom — one box every N days</option>
          </select>
        </label>

        {lockedToDaily && (
          <p className="text-12 text-subtle">
            This habit has sub-items, so its tracker stays Daily.
          </p>
        )}

        {trackerType === 'custom' && (
          <label className="flex flex-col gap-1.5 text-13 font-medium text-muted">
            Repeat every (days)
            <input
              type="number"
              min={1}
              max={365}
              value={intervalDays}
              onChange={(event) => setIntervalDays(event.target.value)}
              className={`${INPUT_CLASS} font-mono`}
            />
          </label>
        )}

        {habit && trackerType !== habit.tracker_type && earliestTick !== null && (
          <p className="rounded-xl border border-line bg-canvas px-3 py-2 text-12 text-muted">
            Past ticks are kept. Only the ones that line up with the new tracker will count.
          </p>
        )}

        {trackerType === 'daily' ? (
          <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface-subtle p-3.5">
            <div>
              <span className="text-13 font-medium text-ink">Sub-items (optional)</span>
              <p className="text-12 text-muted">
                Ticking any sub-item marks the habit done for that day.
              </p>
            </div>
            {subItems.map((item, index) => (
              <div key={item.id ?? `new-${index}`} className="flex items-center gap-2">
                <input
                  value={item.name}
                  maxLength={60}
                  placeholder="For example Art"
                  aria-label={`Sub-item ${index + 1}`}
                  onChange={(event) =>
                    setSubItems((previous) =>
                      previous.map((entry, position) =>
                        position === index ? { ...entry, name: event.target.value } : entry,
                      ),
                    )
                  }
                  className={`${INPUT_CLASS} min-w-0 flex-1 bg-surface`}
                />
                <button
                  type="button"
                  aria-label={`Remove sub-item ${index + 1}`}
                  onClick={() =>
                    setSubItems((previous) =>
                      previous.filter((_, position) => position !== index),
                    )
                  }
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-muted transition-colors hover:border-danger/40 hover:text-danger"
                >
                  <X size={15} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setSubItems((previous) => [...previous, { id: null, name: '' }])}
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-12 font-semibold text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <Plus size={14} />
              Add sub-item
            </button>
          </div>
        ) : (
          <p className="text-12 text-subtle">Sub-items are only available for Daily habits.</p>
        )}

        {message && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-13 text-danger"
          >
            {message}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line bg-surface px-4 py-2 text-13 font-medium text-muted transition-colors duration-150 hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !ready}
            className="rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
