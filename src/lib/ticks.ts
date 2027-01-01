import {
  daysBetween,
  formatDay,
  formatLongDay,
  formatMonth,
  shiftDay,
  shiftMonth,
  weekStart,
} from './dates'
import type { Habit } from './types'

/** How a checkbox should look and behave for one habit on one day. */
export type CellState = 'done' | 'todo' | 'future' | 'blocked'

/** The days of a month that share one period, and where the block starts. */
export type PeriodSpan = { start: number; days: string[] }

/** Days between periods for a habit that repeats every N days. */
function customStep(habit: Habit): number {
  return Math.max(1, Math.round(habit.tracker_interval_days))
}

/**
 * The date a period starts, given any day in it. A daily habit uses the day
 * itself, a weekly habit the Monday of that week, a monthly habit the 1st, and
 * a custom habit counts whole N-day blocks from the habit's start date.
 */
export function periodStartFor(habit: Habit, date: string): string {
  switch (habit.tracker_type) {
    case 'weekly':
      return weekStart(date)
    case 'monthly':
      return `${date.slice(0, 7)}-01`
    case 'custom': {
      const elapsed = daysBetween(habit.start_date, date)
      if (elapsed <= 0) return habit.start_date
      return shiftDay(habit.start_date, Math.floor(elapsed / customStep(habit)) * customStep(habit))
    }
    default:
      return date
  }
}

/** The period just before this one. */
export function previousPeriodStart(habit: Habit, periodStart: string): string {
  switch (habit.tracker_type) {
    case 'weekly':
      return shiftDay(periodStart, -7)
    case 'monthly':
      return `${shiftMonth(periodStart.slice(0, 7), -1)}-01`
    case 'custom':
      return shiftDay(periodStart, -customStep(habit))
    default:
      return shiftDay(periodStart, -1)
  }
}

/** The period just after this one. */
export function nextPeriodStart(habit: Habit, periodStart: string): string {
  switch (habit.tracker_type) {
    case 'weekly':
      return shiftDay(periodStart, 7)
    case 'monthly':
      return `${shiftMonth(periodStart.slice(0, 7), 1)}-01`
    case 'custom':
      return shiftDay(periodStart, customStep(habit))
    default:
      return shiftDay(periodStart, 1)
  }
}

/** The habit's very first period: the one its start date falls in. */
export function firstPeriodStart(habit: Habit): string {
  return periodStartFor(habit, habit.start_date)
}

/**
 * A day counts for a habit when its period has begun, is not before the habit's
 * first period, and is before the archive date (section 8.1). Days that fall
 * outside the habit's own periods are ignored, so a weekly habit is never
 * missed on a day it was not scheduled for.
 */
export function isEligible(habit: Habit, date: string, today: string): boolean {
  if (date > today) return false
  const period = periodStartFor(habit, date)
  if (period > today) return false
  if (period < firstPeriodStart(habit)) return false
  if (habit.archived_on !== null && period >= habit.archived_on) return false
  return true
}

/**
 * Done and Not done can be changed; Future (the period has not begun) and
 * Blocked (before the first period, or on/after the archive date) cannot
 * (section 7.3).
 */
export function cellState(
  habit: Habit,
  date: string,
  done: boolean,
  today: string,
): CellState {
  if (date > today) return 'future'
  const period = periodStartFor(habit, date)
  if (period > today) return 'future'
  if (period < firstPeriodStart(habit)) return 'blocked'
  if (habit.archived_on !== null && period >= habit.archived_on) return 'blocked'
  return done ? 'done' : 'todo'
}

/** "habitId|YYYY-MM-DD" — one key per ticked period. */
export function tickKey(habitId: string, periodStart: string): string {
  return `${habitId}|${periodStart}`
}

/**
 * True when a day counts as done for a habit: its own box is ticked, or, when
 * it has sub-items, any of them is ticked that day.
 */
export function isDoneForDay(
  habit: Habit,
  date: string,
  ticked: ReadonlySet<string>,
  subItems: Habit[],
): boolean {
  if (ticked.has(tickKey(habit.id, periodStartFor(habit, date)))) return true
  return subItems.some((item) => ticked.has(tickKey(item.id, periodStartFor(item, date))))
}

/**
 * Splits a list of days (one month) into the habit's periods, so the grid can
 * draw one box per period instead of one per date. `start` is the position of
 * the block in the list.
 */
export function periodSpans(habit: Habit, days: string[]): PeriodSpan[] {
  const spans: PeriodSpan[] = []
  for (let index = 0; index < days.length; index += 1) {
    const day = days[index]
    const last = spans[spans.length - 1]
    if (last && periodStartFor(habit, last.days[0]) === periodStartFor(habit, day)) {
      last.days.push(day)
    } else {
      spans.push({ start: index, days: [day] })
    }
  }
  return spans
}

/** True when a habit should appear in a month's grid: it had started by the end
 * of the month and was not archived before the month began. */
export function appearsInMonth(habit: Habit, monthStart: string, monthEnd: string): boolean {
  if (habit.start_date > monthEnd) return false
  if (habit.archived_on !== null && habit.archived_on < monthStart) return false
  return true
}

/** The short name of a habit's tracker, for lists: "Daily", "Every 3 days"… */
export function trackerName(habit: Habit): string {
  switch (habit.tracker_type) {
    case 'weekly':
      return 'Weekly'
    case 'monthly':
      return 'Monthly'
    case 'custom':
      return `Every ${customStep(habit)} days`
    default:
      return 'Daily'
  }
}

/** The word for one period of a habit: "day", "week", "month" or "period". */
export function periodUnit(habit: Habit): string {
  switch (habit.tracker_type) {
    case 'weekly':
      return 'week'
    case 'monthly':
      return 'month'
    case 'custom':
      return 'period'
    default:
      return 'day'
  }
}

/**
 * The period a day belongs to, written out: "Week of 5 Jan 2026", "January
 * 2026", "Every 3 days from 5 Jan 2026". Daily habits get the plain date.
 */
export function periodLabel(habit: Habit, date: string): string {
  switch (habit.tracker_type) {
    case 'weekly':
      return `Week of ${formatDay(periodStartFor(habit, date))}`
    case 'monthly':
      return formatMonth(date.slice(0, 7))
    case 'custom':
      return `Every ${customStep(habit)} days from ${formatDay(periodStartFor(habit, date))}`
    default:
      return formatLongDay(date)
  }
}
