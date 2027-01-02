import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, Grid3x3, WifiOff } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import MonthSelector from '../components/MonthSelector'
import MonthGrid from '../components/ticks/MonthGrid'
import TodayList from '../components/ticks/TodayList'
import { LevelPill } from '../components/gamification/Level'
import { SPRING_SNAPPY } from '../components/ui/MotionPrimitives'
import { TickSkeleton } from '../components/ui/Skeleton'
import { currentMonthKey, monthKeyOf, monthStart, shiftDay } from '../lib/dates'
import { tickKey } from '../lib/ticks'
import type { Habit } from '../lib/types'
import { errorText, useCategories, useHabits } from '../hooks/useHabits'
import { useTicks, useToggleTick, type TickChange } from '../hooks/useTicks'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useOnline } from '../hooks/useOnline'
import { useToday } from '../hooks/useToday'

const NO_TICKS: ReadonlySet<string> = new Set()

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
  const [view, setView] = useState<'day' | 'grid' | null>(null)
  const [failed, setFailed] = useState<TickChange[] | null>(null)

  const mode = view ?? (wide ? 'grid' : 'day')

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
        <TickSkeleton />
      </div>
    )
  }

  if (habitsQuery.isError || categoriesQuery.isError || ticksQuery.isError) {
    const error = habitsQuery.error ?? categoriesQuery.error ?? ticksQuery.error
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="Tick" />
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-5">
          <p className="text-14 text-ink">{errorText(error)}</p>
          <button
            type="button"
            onClick={() => {
              void habitsQuery.refetch()
              void categoriesQuery.refetch()
              void ticksQuery.refetch()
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

  function applyChange(changes: TickChange[]) {
    setFailed(null)
    toggle.mutate(changes, { onError: () => setFailed(changes) })
  }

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
        <div className="inline-flex w-fit rounded-xl border border-line bg-surface p-1 elev-xs">
          {VIEWS.map(({ value, label, icon: Icon }) => {
            const isActive = mode === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setView(value)}
                className={[
                  'relative flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-13 font-medium transition-colors duration-150',
                  isActive ? 'text-accent' : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                {isActive && (
                  <motion.span
                    layoutId="tick-view-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-accent/12"
                  />
                )}
                <Icon aria-hidden="true" size={15} strokeWidth={1.8} className="relative z-10" />
                <span className="relative z-10">{label}</span>
              </button>
            )
          })}
        </div>
      )}

      {!online && (
        <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-2.5 text-13 text-muted elev-xs">
          <WifiOff aria-hidden="true" size={15} strokeWidth={1.8} className="text-accent" />
          You are offline. Ticking is paused until you are back.
        </div>
      )}

      {failed && (
        <div className="flex items-center gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-13 text-ink">
          <span>Couldn&apos;t save that tick.</span>
          <button
            type="button"
            onClick={() => applyChange(failed)}
            className="rounded-lg border border-line bg-surface px-3 py-1 text-12 font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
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
