import { monthDays, shiftMonth, weekIndex } from './dates'
import {
  firstPeriodStart,
  isDoneForDay,
  isEligible,
  nextPeriodStart,
  periodStartFor,
  previousPeriodStart,
} from './ticks'
import type { Habit } from './types'

/**
 * Current streak: consecutive ticked periods ending with the current one. If the
 * current period is not ticked yet, the run ends at the previous period instead,
 * so a streak is not broken until the period is over. A daily habit therefore
 * counts days, a weekly habit weeks and a monthly habit months (section 8.1).
 * It crosses months and year boundaries.
 *
 * Pure: give it one habit, the set of that habit's ticked period starts, and
 * today's date. Periods the habit was never scheduled for are not in the set, so
 * they cannot break the run.
 */
export function currentStreak(
  habit: Habit,
  tickedPeriods: ReadonlySet<string>,
  today: string,
): number {
  const first = firstPeriodStart(habit)
  let period = periodStartFor(habit, today)
  if (!tickedPeriods.has(period)) period = previousPeriodStart(habit, period)
  let streak = 0
  while (period >= first && tickedPeriods.has(period)) {
    streak += 1
    period = previousPeriodStart(habit, period)
  }
  return streak
}

/** Every period this habit has been ticked for, as a set of YYYY-MM-DD starts. */
export function tickedPeriodsFor(tickKeys: ReadonlySet<string>, habitId: string): Set<string> {
  const prefix = `${habitId}|`
  const periods = new Set<string>()
  for (const key of tickKeys) {
    if (key.startsWith(prefix)) periods.add(key.slice(prefix.length))
  }
  return periods
}

/**
 * The periods a habit counts as done: its own ticks, plus, for a habit with
 * sub-items, any day a sub-item was ticked. A sub-item's day maps onto its
 * parent's period, so a hobby's streak counts every day one of its parts was done.
 */
export function donePeriodsFor(
  habit: Habit,
  ticked: ReadonlySet<string>,
  subItems: Habit[],
): Set<string> {
  const periods = tickedPeriodsFor(ticked, habit.id)
  for (const item of subItems) {
    for (const day of tickedPeriodsFor(ticked, item.id)) periods.add(periodStartFor(habit, day))
  }
  return periods
}

/**
 * The longest run of ticked periods anywhere in a habit's history (section
 * 8.1). It walks the habit's own periods from its first one to today's, so a run
 * is never broken by a day the habit was not scheduled for, and it counts in the
 * habit's own unit: days, weeks or months.
 */
export function longestStreak(
  habit: Habit,
  donePeriods: ReadonlySet<string>,
  today: string,
): number {
  const last = periodStartFor(habit, today)
  let best = 0
  let run = 0
  for (
    let period = firstPeriodStart(habit);
    period <= last;
    period = nextPeriodStart(habit, period)
  ) {
    if (donePeriods.has(period)) {
      run += 1
      if (run > best) best = run
    } else {
      run = 0
    }
  }
  return best
}

/** How many units were due, and how many of them were done (section 8.1). */
export type Totals = { done: number; eligible: number }

/** One habit's line in the Progress table, with its numbers for a month. */
export type HabitRow = {
  habit: Habit
  /** The category's name, or null when the habit has none. */
  category: string | null
  /** For a sub-item, the habit it hangs under, so a list can show "Hobby › Art". */
  parentName?: string | null
  /** The habit was archived, so the row can say so (section 8.2). */
  archived: boolean
  totals: Totals
  /** A whole number, or null when nothing was eligible that month. */
  percent: number | null
  /** Consecutive ticked periods ending with the current one. */
  current: number
  /** The longest run anywhere in the habit's history. */
  longest: number
}

/**
 * Done and eligible days for one habit across a list of days. A habit counts as
 * done on a day when its own box is ticked or any of its sub-items is, and only
 * days its own period covers are eligible, so a weekly habit is never missed on
 * a day it was not scheduled for. This is the same rule the month grid draws, so
 * the numbers here always match the boxes there.
 */
export function habitTotals(
  habit: Habit,
  days: readonly string[],
  today: string,
  ticked: ReadonlySet<string>,
  subItems: Habit[],
): Totals {
  let done = 0
  let eligible = 0
  for (const day of days) {
    if (!isEligible(habit, day, today)) continue
    eligible += 1
    if (isDoneForDay(habit, day, ticked, subItems)) done += 1
  }
  return { done, eligible }
}

/** The same counts across several habits on one day: "habits ticked that day ÷
 * habits eligible that day" (section 8.1). */
export function dayTotals(
  day: string,
  habits: readonly Habit[],
  today: string,
  ticked: ReadonlySet<string>,
  childrenByParent: ReadonlyMap<string, Habit[]>,
): Totals {
  let done = 0
  let eligible = 0
  for (const habit of habits) {
    if (!isEligible(habit, day, today)) continue
    eligible += 1
    if (isDoneForDay(habit, day, ticked, childrenByParent.get(habit.id) ?? [])) done += 1
  }
  return { done, eligible }
}

/** Adds counts together — a week block or a whole month. */
export function sumTotals(list: readonly Totals[]): Totals {
  let done = 0
  let eligible = 0
  for (const item of list) {
    done += item.done
    eligible += item.eligible
  }
  return { done, eligible }
}

/** A whole-number percentage, or null when nothing was eligible, which the
 * screens show as "–" rather than 0% (section 8.1). */
export function percentOf(totals: Totals): number | null {
  if (totals.eligible === 0) return null
  return Math.round((totals.done / totals.eligible) * 100)
}

/** A block of days sharing one week tint: 1–7, 8–14, 15–21, 22–28, 29–end. */
export type WeekBlock = { index: number; days: string[] }

/**
 * The month split into the same day blocks the grid tints (section 7.2), so a
 * ring and a grid week always mean the same days.
 */
export function weekBlocks(month: string): WeekBlock[] {
  const blocks: WeekBlock[] = []
  for (const day of monthDays(month)) {
    const index = weekIndex(day)
    const block = blocks[index]
    if (block) block.days.push(day)
    else blocks[index] = { index, days: [day] }
  }
  return blocks
}

/** The last `count` months ending with `endMonth`, oldest first. */
export function lastMonths(endMonth: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(endMonth, index - (count - 1)))
}

/** Every eligible habit-day in a month, whether it was ticked or not. Used for
 * the 12-month history bars (section 8.2). */
export function monthTotals(
  month: string,
  habits: readonly Habit[],
  today: string,
  ticked: ReadonlySet<string>,
  childrenByParent: ReadonlyMap<string, Habit[]>,
): Totals {
  return sumTotals(
    monthDays(month).map((day) => dayTotals(day, habits, today, ticked, childrenByParent)),
  )
}

/** Up to `limit` habits with the best rate: %, then completed count, then name
 * (section 8.2). Habits with nothing eligible have no rate and are left out. */
export function topHabits(rows: readonly HabitRow[], limit = 10): HabitRow[] {
  return rows
    .filter((row) => row.totals.eligible > 0)
    .sort(
      (a, b) =>
        (b.percent ?? 0) - (a.percent ?? 0) ||
        b.totals.done - a.totals.done ||
        a.habit.name.localeCompare(b.habit.name),
    )
    .slice(0, limit)
}

/** The column the habit table is sorted by. */
export type SortKey = 'name' | 'category' | 'done' | 'percent' | 'current' | 'longest'

function sortValue(row: HabitRow, key: SortKey): string | number {
  switch (key) {
    case 'name':
      return row.habit.name.toLowerCase()
    case 'category':
      return (row.category ?? '').toLowerCase()
    case 'done':
      return row.totals.done
    case 'percent':
      // Nothing eligible sits below 0% rather than being lifted to the top.
      return row.percent ?? -1
    case 'current':
      return row.current
    default:
      return row.longest
  }
}

/** Rows in the order a heading was clicked. Ties fall back to the name, so the
 * order never jumps about between renders. */
export function sortRows(
  rows: readonly HabitRow[],
  key: SortKey,
  direction: 'asc' | 'desc',
): HabitRow[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const left = sortValue(a, key)
    const right = sortValue(b, key)
    if (typeof left === 'string' || typeof right === 'string') {
      return String(left).localeCompare(String(right)) * sign
    }
    return (left - right) * sign || a.habit.name.localeCompare(b.habit.name)
  })
}
