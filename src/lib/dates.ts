import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  getDate,
  getDaysInMonth,
  parseISO,
  startOfWeek,
} from 'date-fns'

/**
 * Today on the device's own calendar, as YYYY-MM-DD.
 * date-fns formats in local time, so this never shifts across midnight the way
 * Date#toISOString() (which uses UTC) can.
 */
export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

/** A YYYY-MM-DD day shown the friendly way, for example "3 Jan 2026". */
export function formatDay(iso: string): string {
  return format(parseISO(iso), 'd MMM yyyy')
}

/** A YYYY-MM-DD day shown in full, for example "Friday, 3 January". */
export function formatLongDay(iso: string): string {
  return format(parseISO(iso), 'EEEE, d MMMM')
}

/** Move a YYYY-MM-DD day by whole days; a negative number goes back. */
export function shiftDay(iso: string, days: number): string {
  return format(addDays(parseISO(iso), days), 'yyyy-MM-dd')
}

/** Whole days from one day to another; a negative number means "earlier". */
export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from))
}

/** The Monday of the week a day falls in, as YYYY-MM-DD. */
export function weekStart(iso: string): string {
  return format(startOfWeek(parseISO(iso), { weekStartsOn: 1 }), 'yyyy-MM-dd')
}

/** The YYYY-MM month that a YYYY-MM-DD day belongs to. */
export function monthKeyOf(iso: string): string {
  return iso.slice(0, 7)
}

/** The YYYY-MM month today belongs to. */
export function currentMonthKey(): string {
  return todayISO().slice(0, 7)
}

/** Move a YYYY-MM month by whole months; a negative number goes back. */
export function shiftMonth(key: string, months: number): string {
  return format(addMonths(parseISO(`${key}-01`), months), 'yyyy-MM')
}

/** A YYYY-MM month shown the friendly way, for example "January 2026". */
export function formatMonth(key: string): string {
  return format(parseISO(`${key}-01`), 'MMMM yyyy')
}

/** True when a month is entirely in the future, so it cannot be opened. */
export function isFutureMonth(key: string): boolean {
  return key > currentMonthKey()
}

/** The first day of a month as YYYY-MM-DD. */
export function monthStart(key: string): string {
  return `${key}-01`
}

/** The last day of a month as YYYY-MM-DD. */
export function monthEnd(key: string): string {
  return `${key}-${String(getDaysInMonth(parseISO(`${key}-01`))).padStart(2, '0')}`
}

/** Every day of a month as YYYY-MM-DD, in order. */
export function monthDays(key: string): string[] {
  const total = getDaysInMonth(parseISO(`${key}-01`))
  return Array.from(
    { length: total },
    (_, index) => `${key}-${String(index + 1).padStart(2, '0')}`,
  )
}

/** The week block a day falls in: 0 for days 1-7, 1 for 8-14, and so on. */
export function weekIndex(iso: string): number {
  return Math.floor((getDate(parseISO(iso)) - 1) / 7)
}

/** The day number of the month, for example 3. */
export function dayOfMonth(iso: string): number {
  return getDate(parseISO(iso))
}

/** A single letter for the weekday, for example "F" for Friday. */
export function weekdayLetter(iso: string): string {
  return format(parseISO(iso), 'EEEEE')
}
