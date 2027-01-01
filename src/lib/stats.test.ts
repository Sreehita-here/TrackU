import { describe, expect, it } from 'vitest'
import { tickKey } from './ticks'
import type { Habit } from './types'
import {
  currentStreak,
  dayTotals,
  donePeriodsFor,
  habitTotals,
  lastMonths,
  longestStreak,
  monthTotals,
  percentOf,
  sortRows,
  sumTotals,
  tickedPeriodsFor,
  topHabits,
  weekBlocks,
  type HabitRow,
} from './stats'

/** A habit with sensible defaults, so each test only states what it needs. */
function habit(partial: Partial<Habit> & { id: string }): Habit {
  return {
    category_id: null,
    name: partial.id,
    start_date: '2026-01-01',
    archived_on: null,
    tracker_type: 'daily',
    tracker_interval_days: 1,
    parent_id: null,
    sort_order: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    ...partial,
  }
}

/** A set of tick keys from "habitId, date" pairs. */
function ticks(...pairs: [string, string][]): Set<string> {
  return new Set(pairs.map(([id, date]) => tickKey(id, date)))
}

/** A finished Progress table row. */
function row(name: string, done: number, eligible: number, current = 0, longest = 0): HabitRow {
  return {
    habit: habit({ id: name, name }),
    category: null,
    archived: false,
    totals: { done, eligible },
    percent: percentOf({ done, eligible }),
    current,
    longest,
  }
}

describe('percentOf', () => {
  it('rounds to a whole number', () => {
    expect(percentOf({ done: 7, eligible: 10 })).toBe(70)
    expect(percentOf({ done: 2, eligible: 3 })).toBe(67)
    expect(percentOf({ done: 0, eligible: 4 })).toBe(0)
  })

  it('has no answer when nothing was eligible, so the screen shows a dash', () => {
    expect(percentOf({ done: 0, eligible: 0 })).toBeNull()
  })
})

describe('currentStreak', () => {
  it('counts a run across the year boundary (section 14)', () => {
    const daily = habit({ id: 'a', start_date: '2026-12-20' })
    const ticked = ticks(
      ['a', '2026-12-30'],
      ['a', '2026-12-31'],
      ['a', '2027-01-01'],
      ['a', '2027-01-02'],
    )
    expect(currentStreak(daily, tickedPeriodsFor(ticked, 'a'), '2027-01-02')).toBe(4)
  })

  it('ends yesterday when today is not ticked yet', () => {
    const daily = habit({ id: 'a', start_date: '2026-12-20' })
    const ticked = ticks(
      ['a', '2026-12-30'],
      ['a', '2026-12-31'],
      ['a', '2027-01-01'],
      ['a', '2027-01-02'],
    )
    expect(currentStreak(daily, tickedPeriodsFor(ticked, 'a'), '2027-01-03')).toBe(4)
  })

  it('is nought when neither today nor yesterday is ticked', () => {
    const daily = habit({ id: 'a' })
    const ticked = ticks(['a', '2026-12-30'])
    expect(currentStreak(daily, tickedPeriodsFor(ticked, 'a'), '2027-01-02')).toBe(0)
  })

  it('counts weeks for a weekly habit, not days', () => {
    const weekly = habit({ id: 'w', start_date: '2026-01-05', tracker_type: 'weekly' })
    const ticked = ticks(['w', '2026-01-05'], ['w', '2026-01-12'])
    expect(currentStreak(weekly, tickedPeriodsFor(ticked, 'w'), '2026-01-18')).toBe(2)
  })
})

describe('longestStreak', () => {
  it('finds the longest run anywhere in the history', () => {
    const daily = habit({ id: 'a' })
    const long = Array.from({ length: 22 }, (_, index) => tickKey('a', `2026-03-${index + 10}`))
    const ticked = ticks(
      ['a', '2026-01-01'],
      ['a', '2026-01-02'],
      ['a', '2026-01-03'],
      ['a', '2026-01-04'],
      ['a', '2026-01-05'],
      ['a', '2026-02-01'],
      ['a', '2026-02-02'],
      ['a', '2026-02-03'],
    )
    const all = new Set([...ticked, ...long])
    expect(longestStreak(daily, tickedPeriodsFor(all, 'a'), '2026-03-31')).toBe(22)
  })

  it('is not broken by the end of the year', () => {
    const daily = habit({ id: 'a', start_date: '2026-12-28' })
    const ticked = ticks(
      ['a', '2026-12-30'],
      ['a', '2026-12-31'],
      ['a', '2027-01-01'],
      ['a', '2027-01-02'],
    )
    expect(longestStreak(daily, tickedPeriodsFor(ticked, 'a'), '2027-01-05')).toBe(4)
  })

  it('counts whole weeks for a weekly habit', () => {
    const weekly = habit({ id: 'w', start_date: '2026-01-05', tracker_type: 'weekly' })
    const ticked = ticks(['w', '2026-01-05'], ['w', '2026-01-12'], ['w', '2026-01-19'])
    expect(longestStreak(weekly, tickedPeriodsFor(ticked, 'w'), '2026-01-25')).toBe(3)
  })
})

describe('habitTotals', () => {
  it('matches a hand count and the section 8.1 example', () => {
    const daily = habit({ id: 'a', start_date: '2026-01-01' })
    const days = Array.from({ length: 31 }, (_, index) => `2026-01-${String(index + 1).padStart(2, '0')}`)
    // Seven ticked days out of the ten days that had started by 10 January.
    const ticked = new Set(days.slice(0, 7).map((day) => tickKey('a', day)))
    expect(habitTotals(daily, days.slice(0, 10), '2026-01-10', ticked, [])).toEqual({
      done: 7,
      eligible: 10,
    })
    expect(percentOf(habitTotals(daily, days.slice(0, 10), '2026-01-10', ticked, []))).toBe(70)
  })

  it('never counts a day before the habit started', () => {
    const late = habit({ id: 'l', start_date: '2026-01-05' })
    const days = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04']
    expect(habitTotals(late, days, '2026-01-10', new Set(), [])).toEqual({ done: 0, eligible: 0 })
  })

  it('stops counting days on the archive date', () => {
    const gone = habit({ id: 'g', archived_on: '2026-01-03' })
    const ticked = ticks(['g', '2026-01-02'])
    expect(
      habitTotals(gone, ['2026-01-02', '2026-01-03', '2026-01-04'], '2026-01-10', ticked, []),
    ).toEqual({ done: 1, eligible: 1 })
  })

  it('counts every day of a weekly habit that has begun, like the grid', () => {
    const weekly = habit({ id: 'w', start_date: '2026-01-05', tracker_type: 'weekly' })
    const week = [
      '2026-01-05',
      '2026-01-06',
      '2026-01-07',
      '2026-01-08',
      '2026-01-09',
      '2026-01-10',
      '2026-01-11',
    ]
    const ticked = ticks(['w', '2026-01-05'])
    expect(habitTotals(weekly, week, '2026-01-11', ticked, [])).toEqual({ done: 7, eligible: 7 })
    // Four days have begun by Thursday, so only those four count.
    expect(habitTotals(weekly, week, '2026-01-08', ticked, [])).toEqual({ done: 4, eligible: 4 })
    // Nothing ticked: the week is due and missed.
    expect(habitTotals(weekly, week, '2026-01-11', new Set(), [])).toEqual({ done: 0, eligible: 7 })
  })

  it('rolls a sub-item tick up into its habit', () => {
    const hobby = habit({ id: 'hobby' })
    const art = habit({ id: 'art', name: 'Art', parent_id: 'hobby', start_date: '2026-01-01' })
    const ticked = ticks(['art', '2026-01-03'])
    expect(habitTotals(hobby, ['2026-01-03'], '2026-01-03', ticked, [art])).toEqual({
      done: 1,
      eligible: 1,
    })
    // Without the sub-item listed, the habit's own box is what counts.
    expect(habitTotals(hobby, ['2026-01-03'], '2026-01-03', ticked, [])).toEqual({
      done: 0,
      eligible: 1,
    })
    expect(donePeriodsFor(hobby, ticked, [art]).has('2026-01-03')).toBe(true)
    expect(currentStreak(hobby, donePeriodsFor(hobby, ticked, [art]), '2026-01-03')).toBe(1)
  })
})

describe('dayTotals', () => {
  const hobby = habit({ id: 'hobby' })
  const art = habit({ id: 'art', name: 'Art', parent_id: 'hobby' })
  const future = habit({ id: 'f', start_date: '2026-02-01' })
  const ticked = ticks(['art', '2026-01-03'])

  it('counts habits ticked over habits eligible that day', () => {
    expect(dayTotals('2026-01-03', [hobby, future], '2026-01-03', ticked, new Map())).toEqual({
      done: 0,
      eligible: 1,
    })
    expect(
      dayTotals('2026-01-03', [hobby, future], '2026-01-03', ticked, new Map([['hobby', [art]]])),
    ).toEqual({ done: 1, eligible: 1 })
  })

  it('leaves out habits that had not started', () => {
    expect(dayTotals('2026-01-03', [future], '2026-01-03', ticked, new Map())).toEqual({
      done: 0,
      eligible: 0,
    })
  })
})

describe('sumTotals', () => {
  it('adds the parts up', () => {
    expect(sumTotals([{ done: 1, eligible: 2 }, { done: 2, eligible: 3 }])).toEqual({
      done: 3,
      eligible: 5,
    })
    expect(sumTotals([])).toEqual({ done: 0, eligible: 0 })
  })
})

describe('weekBlocks', () => {
  it('splits a 31-day month into 7, 7, 7, 7, 3', () => {
    expect(weekBlocks('2026-01').map((block) => block.days.length)).toEqual([7, 7, 7, 7, 3])
    expect(weekBlocks('2026-01')[4].days).toEqual(['2026-01-29', '2026-01-30', '2026-01-31'])
  })

  it('splits a 28-day month into four weeks', () => {
    expect(weekBlocks('2026-02').map((block) => block.days.length)).toEqual([7, 7, 7, 7])
  })

  it('handles a leap February', () => {
    expect(weekBlocks('2028-02').map((block) => block.days.length)).toEqual([7, 7, 7, 7, 1])
  })
})

describe('lastMonths', () => {
  it('ends with the given month, oldest first', () => {
    const months = lastMonths('2027-01', 12)
    expect(months).toHaveLength(12)
    expect(months[0]).toBe('2026-02')
    expect(months[11]).toBe('2027-01')
  })

  it('steps back over a year boundary', () => {
    expect(lastMonths('2026-01', 12)[0]).toBe('2025-02')
  })
})

describe('monthTotals', () => {
  it('has nothing to count with no habits', () => {
    expect(monthTotals('2026-01', [], '2026-01-31', new Set(), new Map())).toEqual({
      done: 0,
      eligible: 0,
    })
    expect(percentOf(monthTotals('2026-01', [], '2026-01-31', new Set(), new Map()))).toBeNull()
  })

  it('leaves a month that has not started empty, so it shows a dash', () => {
    const daily = habit({ id: 'a' })
    const totals = monthTotals('2026-06', [daily], '2026-01-31', new Set(), new Map())
    expect(percentOf(totals)).toBeNull()
  })
})

describe('topHabits', () => {
  it('ranks by percent, then completed count, then name', () => {
    const rows = [row('Alpha', 5, 10), row('Beta', 2, 4), row('Gamma', 0, 0), row('Delta', 9, 10)]
    expect(topHabits(rows).map((item) => item.habit.name)).toEqual(['Delta', 'Alpha', 'Beta'])
  })

  it('keeps to the limit', () => {
    const rows = [row('Alpha', 5, 10), row('Beta', 2, 4), row('Delta', 9, 10)]
    expect(topHabits(rows, 2)).toHaveLength(2)
  })
})

describe('sortRows', () => {
  const rows = [row('Beta', 0, 4, 0, 1), row('Alpha', 5, 10, 2, 9), row('Gamma', 0, 0)]

  it('sorts by name in both directions', () => {
    expect(sortRows(rows, 'name', 'asc').map((item) => item.habit.name)).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ])
    expect(sortRows(rows, 'name', 'desc').map((item) => item.habit.name)).toEqual([
      'Gamma',
      'Beta',
      'Alpha',
    ])
  })

  it('sorts by percent and keeps rows with no rate at the bottom', () => {
    expect(sortRows(rows, 'percent', 'desc').map((item) => item.habit.name)).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ])
    expect(sortRows(rows, 'percent', 'asc').map((item) => item.habit.name)).toEqual([
      'Gamma',
      'Beta',
      'Alpha',
    ])
  })

  it('sorts by counts and streaks', () => {
    expect(sortRows(rows, 'done', 'desc').map((item) => item.habit.name)).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ])
    expect(sortRows(rows, 'longest', 'desc').map((item) => item.habit.name)).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ])
  })

  it('does not change the list it was given', () => {
    sortRows(rows, 'name', 'asc')
    expect(rows.map((item) => item.habit.name)).toEqual(['Beta', 'Alpha', 'Gamma'])
  })
})
