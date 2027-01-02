import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChartColumn } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import MonthSelector from '../components/MonthSelector'
import LevelCard from '../components/gamification/Level'
import DailyChart, { type DayPoint } from '../components/progress/DailyChart'
import HabitTable from '../components/progress/HabitTable'
import History, { type HistoryPoint } from '../components/progress/History'
import Rings, { type RingPoint } from '../components/progress/Rings'
import Summary from '../components/progress/Summary'
import TopHabits from '../components/progress/TopHabits'
import EmptyState from '../components/ui/EmptyState'
import { RevealItem } from '../components/ui/MotionPrimitives'
import { ProgressSkeleton } from '../components/ui/Skeleton'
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
const HISTORY_MONTHS = 12

export default function Progress() {
  const today = useToday()
  const habitsQuery = useHabits()
  const categoriesQuery = useCategories()
  const ticksQuery = useTicks()

  const [month, setMonth] = useState(currentMonthKey)

  const habits = habitsQuery.data ?? []
  const ticked = ticksQuery.data ?? NO_TICKS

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

  const monthParents = useMemo(
    () => parents.filter((habit) => appearsInMonth(habit, monthStart(month), monthEnd(month))),
    [parents, month],
  )

  const points: DayPoint[] = useMemo(
    () =>
      days.map((day) => {
        const totals = dayTotals(day, monthParents, today, ticked, childrenByParent)
        return { day, done: totals.done, eligible: totals.eligible, percent: percentOf(totals) }
      }),
    [days, monthParents, today, ticked, childrenByParent],
  )

  const monthSummary = useMemo(() => sumTotals(points), [points])
  const todaySummary = useMemo(
    () => dayTotals(today, parents, today, ticked, childrenByParent),
    [today, parents, ticked, childrenByParent],
  )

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
        <ProgressSkeleton />
      </div>
    )
  }

  if (habitsQuery.isError || categoriesQuery.isError || ticksQuery.isError) {
    const error = habitsQuery.error ?? categoriesQuery.error ?? ticksQuery.error
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="Progress" />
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

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Progress">
        <MonthSelector month={month} onChange={setMonth} />
      </PageHeader>

      <RevealItem index={0}>
        <LevelCard totalTicks={ticked.size} />
      </RevealItem>

      {parents.length === 0 ? (
        <EmptyState
          icon={ChartColumn}
          title="No progress data yet"
          description="Add your first habit and tick off a few days to unlock weekly rings, streaks, and historical trends."
          action={
            <Link
              to="/habits"
              className="inline-flex items-center rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity hover:opacity-90"
            >
              Add a habit
            </Link>
          }
        />
      ) : (
        <>
          <RevealItem index={1}>
            <Summary monthName={formatMonth(month)} month={monthSummary} today={todaySummary} />
          </RevealItem>

          <RevealItem index={2}>
            <Rings rings={rings} />
          </RevealItem>

          <RevealItem index={3}>
            <DailyChart points={points} />
          </RevealItem>

          <RevealItem index={4}>
            <div className="grid gap-5 wide:grid-cols-3">
              <div className="wide:col-span-2">
                <HabitTable rows={rows} />
              </div>
              <TopHabits rows={topRows} />
            </div>
          </RevealItem>

          <RevealItem index={5}>
            <History points={history} selected={month} onSelect={setMonth} />
          </RevealItem>
        </>
      )}
    </div>
  )
}
