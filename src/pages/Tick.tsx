import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, Grid3x3, WifiOff } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import MonthSelector from '../components/MonthSelector'
import MonthGrid from '../components/ticks/MonthGrid'
import TodayList from '../components/ticks/TodayList'
import { LevelPill } from '../components/gamification/Level'
import { currentMonthKey, monthKeyOf, monthStart, shiftDay } from '../lib/dates'
import { tickKey } from '../lib/ticks'
import type { Habit } from '../lib/types'
import { errorText, useCategories, useHabits } from '../hooks/useHabits'
import { useTicks, useToggleTick, type TickChange } from '../hooks/useTicks'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useOnline } from '../hooks/useOnline'
import { useToday } from '../hooks/useToday'

const NO_TICKS: ReadonlySet<string> = new Set()

/** The two ways to look at the ticks; only shown on the phone width. */
const VIEWS: { value: 'day' | 'grid'; label: string; icon: typeof CalendarDays }[] = [
  { value: 'day', label: 'Today', icon: CalendarDays },
  { value: 'grid', label: 'Month grid', icon: Grid3x3 },
]

export default function Tick() {
  const today = useToday()
  const online = useOnline()
  const wide = useMediaQuery('(min-width: 900px)')

  const habitsQuery = useHabits()
  const categoriesQuery = useCategories()
  const ticksQuery = useTicks()
  const toggle = useToggleTick()

  const [selectedDate, setSelectedDate] = useState(today)
  // null means "whatever suits this screen": grid on laptop, day list on phone.
  const [view, setView] = useState<'day' | 'grid' | null>(null)
  const [failed, setFailed] = useState<TickChange[] | null>(null)

  const mode = view ?? (wide ? 'grid' : 'day')

  // When midnight passes, keep following today if that is what was on screen.
  const lastToday = useRef(today)
  useEffect(() => {
    if (lastToday.current === today) return
    const previous = lastToday.current
    lastToday.current = today
    setSelectedDate((current) => (current === previous ? today : current))
  }, [today])

  const activeHabits = useMemo(
    () => (habitsQuery.data ?? []).filter((habit) => habit.archived_on === null),
    [habitsQuery.data],
  )
  // Sub-items are habits too; they hang under their parent instead of in a group.
  const parents = useMemo(
    () => activeHabits.filter((habit) => habit.parent_id === null),
    [activeHabits],
  )
  const childrenByParent = useMemo(() => {
    const map = new Map<string, Habit[]>()
    for (const habit of activeHabits) {
      if (habit.parent_id === null) continue
      const list = map.get(habit.parent_id)
      if (list) list.push(habit)
      else map.set(habit.parent_id, [habit])
    }
    return map
  }, [activeHabits])
  const ticked = ticksQuery.data ?? NO_TICKS

  if (habitsQuery.isPending || categoriesQuery.isPending || ticksQuery.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Tick" />
        <p className="text-15 text-muted">Loading…</p>
      </div>
    )
  }

  if (habitsQuery.isError || categoriesQuery.isError || ticksQuery.isError) {
    const error = habitsQuery.error ?? categoriesQuery.error ?? ticksQuery.error
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Tick" />
        <p className="text-15 text-ink">{errorText(error)}</p>
        <button
          type="button"
          onClick={() => {
            void habitsQuery.refetch()
            void categoriesQuery.refetch()
            void ticksQuery.refetch()
          }}
          className="w-fit rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
        >
          Retry
        </button>
      </div>
    )
  }

  const categories = categoriesQuery.data ?? []

  /** The box flips straight away; on failure the hook puts it back. */
  function applyChange(changes: TickChange[]) {
    setFailed(null)
    toggle.mutate(changes, { onError: () => setFailed(changes) })
  }

  /**
   * Ticking a habit marks the day. A habit with sub-items counts as done once
   * any sub-item is ticked, so un-ticking its box clears the whole day: the
   * habit and every one of its sub-items.
   */
  function toggleTick(habit: Habit, periodStart: string) {
    const subItems = childrenByParent.get(habit.id) ?? []
    const done =
      ticked.has(tickKey(habit.id, periodStart)) ||
      subItems.some((item) => ticked.has(tickKey(item.id, periodStart)))
    if (done) {
      applyChange([
        { habitId: habit.id, date: periodStart, done: false },
        ...subItems.map((item) => ({ habitId: item.id, date: periodStart, done: false })),
      ])
    } else {
      applyChange([{ habitId: habit.id, date: periodStart, done: true }])
    }
  }

  function changeMonth(month: string) {
    setSelectedDate(month === currentMonthKey() ? today : monthStart(month))
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Tick">
        <LevelPill totalTicks={ticked.size} />
        <MonthSelector month={monthKeyOf(selectedDate)} onChange={changeMonth} />
      </PageHeader>

      {!wide && (
        <div className="inline-flex w-fit rounded-md border border-line bg-surface p-0.5">
          {VIEWS.map(({ value, label, icon: Icon }) => {
            const isActive = mode === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setView(value)}
                className={[
                  'flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-13 transition-colors duration-150',
                  isActive ? 'bg-accent/15 font-medium text-accent' : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                <Icon aria-hidden="true" size={15} strokeWidth={1.5} />
                {label}
              </button>
            )
          })}
        </div>
      )}

      {!online && (
        <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-13 text-muted">
          <WifiOff aria-hidden="true" size={15} strokeWidth={1.5} className="text-accent" />
          You are offline. Ticking is paused until you are back.
        </div>
      )}

      {failed && (
        <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-13 text-ink">
          Couldn&apos;t save.
          <button
            type="button"
            onClick={() => applyChange(failed)}
            className="rounded-md border border-line px-2 py-0.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
          >
            Retry
          </button>
        </div>
      )}

      {mode === 'grid' ? (
        <MonthGrid
          month={monthKeyOf(selectedDate)}
          today={today}
          habits={parents}
          childrenByParent={childrenByParent}
          categories={categories}
          ticked={ticked}
          online={online}
          onToggle={toggleTick}
        />
      ) : (
        <TodayList
          date={selectedDate}
          today={today}
          habits={parents}
          childrenByParent={childrenByParent}
          categories={categories}
          ticked={ticked}
          online={online}
          onToggle={toggleTick}
          onPrev={() => setSelectedDate(shiftDay(selectedDate, -1))}
          onNext={() => setSelectedDate(shiftDay(selectedDate, 1))}
        />
      )}
    </div>
  )
}
