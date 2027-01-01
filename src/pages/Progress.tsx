import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/layout/PageHeader'
import MonthSelector from '../components/MonthSelector'
import LevelCard from '../components/gamification/Level'
import DailyChart, { type DayPoint } from '../components/progress/DailyChart'
import HabitTable from '../components/progress/HabitTable'
import History, { type HistoryPoint } from '../components/progress/History'
import Rings, { type RingPoint } from '../components/progress/Rings'
import Summary from '../components/progress/Summary'
import TopHabits from '../components/progress/TopHabits'
import {
  currentMonthKey,
  dayOfMonth,
  formatMonth,
  monthDays,
  monthEnd,
  monthStart,
} from '../lib/dates'
import { appearsInMonth } from '../lib/ticks'
import {
  currentStreak,
  dayTotals,
  donePeriodsFor,
  habitTotals,
  lastMonths,
  longestStreak,
  monthTotals,
  percentOf,
  sumTotals,
  weekBlocks,
  type HabitRow,
} from '../lib/stats'
import type { Habit } from '../lib/types'
import { errorText, useCategories, useHabits } from '../hooks/useHabits'
import { useTicks } from '../hooks/useTicks'
import { useToday } from '../hooks/useToday'

const NO_TICKS: ReadonlySet<string> = new Set()

/** How the last twelve months are counted. */
const HISTORY_MONTHS = 12

export default function Progress() {
  const today = useToday()
  const habitsQuery = useHabits()
  const categoriesQuery = useCategories()
  const ticksQuery = useTicks()

  // The month being looked at; starts on the current one (section 5).
  const [month, setMonth] = useState(currentMonthKey)

  const habits = habitsQuery.data ?? []
  const ticked = ticksQuery.data ?? NO_TICKS

  // Sub-items are habits too; they hang under their parent and roll into it.
  const parents = useMemo(() => habits.filter((habit) => habit.parent_id === null), [habits])
  const childrenByParent = useMemo(() => {
    const map = new Map<string, Habit[]>()
    for (const habit of habits) {
      if (habit.parent_id === null) continue
      const list = map.get(habit.parent_id)
      if (list) list.push(habit)
      else map.set(habit.parent_id, [habit])
    }
    return map
  }, [habits])
  const categoryNames = useMemo(() => {
    const map = new Map<string, string>()
    for (const category of categoriesQuery.data ?? []) map.set(category.id, category.name)
    return map
  }, [categoriesQuery.data])

  const days = useMemo(() => monthDays(month), [month])

  /**
   * The habits that were live during this month, archived ones included, so a
   * past month shows them labelled Archived (section 8.2).
   */
  const monthParents = useMemo(
    () => parents.filter((habit) => appearsInMonth(habit, monthStart(month), monthEnd(month))),
    [parents, month],
  )

  // 3 — one bar per day, all counted the same way the month grid draws them.
  const points: DayPoint[] = useMemo(
    () =>
      days.map((day) => {
        const totals = dayTotals(day, monthParents, today, ticked, childrenByParent)
        return { day, done: totals.done, eligible: totals.eligible, percent: percentOf(totals) }
      }),
    [days, monthParents, today, ticked, childrenByParent],
  )

  // 1 — the month and today at a glance (section 8.1).
  const monthSummary = useMemo(() => sumTotals(points), [points])
  const todaySummary = useMemo(
    () => dayTotals(today, parents, today, ticked, childrenByParent),
    [today, parents, ticked, childrenByParent],
  )

  // 2 — one ring per block of days in the month.
  const rings: RingPoint[] = useMemo(
    () =>
      weekBlocks(month).map((block) => {
        const totals = sumTotals(
          block.days.map((day) => dayTotals(day, monthParents, today, ticked, childrenByParent)),
        )
        return {
          index: block.index,
          label: `${dayOfMonth(block.days[0])}–${dayOfMonth(block.days[block.days.length - 1])}`,
          done: totals.done,
          eligible: totals.eligible,
          percent: percentOf(totals),
        }
      }),
    [month, monthParents, today, ticked, childrenByParent],
  )

  // 4 and 5 — one line per habit, with its streaks over all history.
  const rows: HabitRow[] = useMemo(
    () =>
      monthParents.map((habit) => {
        const subItems = childrenByParent.get(habit.id) ?? []
        const totals = habitTotals(habit, days, today, ticked, subItems)
        const done = donePeriodsFor(habit, ticked, subItems)
        return {
          habit,
          category:
            habit.category_id === null ? null : (categoryNames.get(habit.category_id) ?? null),
          archived: habit.archived_on !== null,
          totals,
          percent: percentOf(totals),
          current: currentStreak(habit, done, today),
          longest: longestStreak(habit, done, today),
        }
      }),
    [monthParents, days, today, ticked, childrenByParent, categoryNames],
  )

  // 5 — the top list also shows each sub-item on its own line, under its habit.
  const topRows: HabitRow[] = useMemo(
    () =>
      rows.flatMap((row) => {
        const live = (childrenByParent.get(row.habit.id) ?? []).filter((item) =>
          appearsInMonth(item, monthStart(month), monthEnd(month)),
        )
        return [
          row,
          ...live.map((item) => {
            const totals = habitTotals(item, days, today, ticked, [])
            const done = donePeriodsFor(item, ticked, [])
            return {
              habit: item,
              parentName: row.habit.name,
              category: row.category,
              archived: item.archived_on !== null,
              totals,
              percent: percentOf(totals),
              current: currentStreak(item, done, today),
              longest: longestStreak(item, done, today),
            }
          }),
        ]
      }),
    [rows, childrenByParent, month, days, today, ticked],
  )

  // 6 — the last twelve months, each counted with the habits live at the time.
  const history: HistoryPoint[] = useMemo(
    () =>
      lastMonths(month, HISTORY_MONTHS).map((key) => {
        const live = parents.filter((habit) => appearsInMonth(habit, monthStart(key), monthEnd(key)))
        const totals = monthTotals(key, live, today, ticked, childrenByParent)
        return {
          month: key,
          done: totals.done,
          eligible: totals.eligible,
          percent: percentOf(totals),
        }
      }),
    [month, parents, today, ticked, childrenByParent],
  )

  if (habitsQuery.isPending || categoriesQuery.isPending || ticksQuery.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Progress" />
        <p className="text-15 text-muted">Loading…</p>
      </div>
    )
  }

  if (habitsQuery.isError || categoriesQuery.isError || ticksQuery.isError) {
    const error = habitsQuery.error ?? categoriesQuery.error ?? ticksQuery.error
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Progress" />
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Progress">
        <MonthSelector month={month} onChange={setMonth} />
      </PageHeader>

      <LevelCard totalTicks={ticked.size} />

      {parents.length === 0 ? (
        <p className="text-15 text-muted">
          Nothing to show yet.{' '}
          <Link to="/habits" className="text-ink underline underline-offset-2">
            Add a habit
          </Link>{' '}
          and start ticking.
        </p>
      ) : (
        <>
          <Summary monthName={formatMonth(month)} month={monthSummary} today={todaySummary} />
          <Rings rings={rings} />
          <DailyChart points={points} />
          <div className="grid gap-6 wide:grid-cols-3">
            <div className="wide:col-span-2">
              <HabitTable rows={rows} />
            </div>
            <TopHabits rows={topRows} />
          </div>
          <History points={history} selected={month} onSelect={setMonth} />
        </>
      )}
    </div>
  )
}
