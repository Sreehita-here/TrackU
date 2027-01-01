import { Fragment, useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Category, Habit } from '../../lib/types'
import { formatLongDay } from '../../lib/dates'
import {
  cellState,
  isDoneForDay,
  isEligible,
  periodLabel,
  periodStartFor,
  periodUnit,
  tickKey,
} from '../../lib/ticks'
import { currentStreak, donePeriodsFor, tickedPeriodsFor } from '../../lib/stats'
import TickBox from './TickBox'

const UNCATEGORISED = '__uncategorised__'

type TodayListProps = {
  date: string
  today: string
  habits: Habit[]
  /** The sub-items of each habit, keyed by the habit's id. */
  childrenByParent: Map<string, Habit[]>
  categories: Category[]
  ticked: ReadonlySet<string>
  online: boolean
  /** Called with the habit and the first day of the period being ticked. */
  onToggle: (habit: Habit, periodStart: string) => void
  onPrev: () => void
  onNext: () => void
}

const ARROW_CLASS =
  'rounded-md p-1.5 text-muted transition-colors duration-150 hover:text-accent disabled:opacity-30'

/**
 * The phone view (section 7.1): one day at a time, grouped by category, with a
 * 44px checkbox, the name and the current streak on each row.
 */
export default function TodayList({
  date,
  today,
  habits,
  childrenByParent,
  categories,
  ticked,
  online,
  onToggle,
  onPrev,
  onNext,
}: TodayListProps) {
  const groups = useMemo(() => {
    const uncategorised = habits.filter(
      (habit) => !categories.some((category) => category.id === habit.category_id),
    )
    return [
      ...categories.map((category) => ({
        key: category.id,
        title: category.name,
        habits: habits.filter((habit) => habit.category_id === category.id),
      })),
      { key: UNCATEGORISED, title: 'Uncategorised', habits: uncategorised },
    ].filter((group) => group.habits.length > 0)
  }, [habits, categories])

  // A habit counts towards the day once its own period has started, and it is
  // done when its own box is ticked or any of its sub-items is.
  const started = habits.filter((habit) => isEligible(habit, date, today))
  const done = started.filter((habit) =>
    isDoneForDay(habit, date, ticked, childrenByParent.get(habit.id) ?? []),
  ).length
  const share = started.length === 0 ? 0 : done / started.length
  const canGoNext = date < today

  const streaks = useMemo(() => {
    const map = new Map<string, number>()
    for (const habit of habits) {
      const subItems = childrenByParent.get(habit.id) ?? []
      map.set(habit.id, currentStreak(habit, donePeriodsFor(habit, ticked, subItems), today))
    }
    return map
  }, [habits, ticked, today, childrenByParent])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous day" onClick={onPrev} className={ARROW_CLASS}>
              <ChevronLeft aria-hidden="true" size={18} strokeWidth={1.5} />
            </button>
            <span className="text-15 font-medium text-ink">{formatLongDay(date)}</span>
            <button
              type="button"
              aria-label="Next day"
              onClick={onNext}
              disabled={!canGoNext}
              className={ARROW_CLASS}
            >
              <ChevronRight aria-hidden="true" size={18} strokeWidth={1.5} />
            </button>
          </div>
          <span className="text-18 font-semibold text-ink tabular-nums">
            {Math.round(share * 100)}%
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-13 text-muted">
            {done} of {started.length} done
          </span>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
            <div
              className="glow-soft h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${share * 100}%` }}
            />
          </div>
        </div>
      </div>

      {started.length === 0 ? (
        <p className="text-15 text-muted">Nothing to tick on this day.</p>
      ) : (
        groups.map((group) => (
          <section key={group.key} className="flex flex-col gap-1.5">
            <h2 className="px-1 text-13 font-medium tracking-wider text-muted uppercase">
              {group.title}
            </h2>
            <ul className="flex flex-col gap-1.5">
              {group.habits.map((habit) => {
                const period = periodStartFor(habit, date)
                const subItems = childrenByParent.get(habit.id) ?? []
                const isDone = isDoneForDay(habit, date, ticked, subItems)
                const state = cellState(habit, date, isDone, today)
                const streak = streaks.get(habit.id) ?? 0
                const unit = periodUnit(habit)
                // Daily habits already show the date in the header above.
                const periodText = habit.tracker_type === 'daily' ? null : periodLabel(habit, period)
                const shownChildren = subItems.filter((child) => isEligible(child, date, today))
                return (
                  <Fragment key={habit.id}>
                    <li className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2 transition-colors duration-150 hover:border-accent/40">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-15 text-ink">{habit.name}</div>
                        {periodText && <div className="text-13 text-muted">{periodText}</div>}
                      </div>
                      <TickBox
                        state={state}
                        size="day"
                        disabled={!online}
                        label={`${habit.name}, ${periodLabel(habit, period)}, ${isDone ? 'done' : 'not done'}`}
                        onClick={() => onToggle(habit, period)}
                      />
                      <span className="min-w-12 flex-1 text-right text-13 text-muted">
                        {streak} {unit}
                        {streak === 1 ? '' : 's'}
                      </span>
                    </li>
                    {shownChildren.map((child) => {
                      const childDone = ticked.has(tickKey(child.id, date))
                      const childStreak = currentStreak(
                        child,
                        tickedPeriodsFor(ticked, child.id),
                        today,
                      )
                      return (
                        <li
                          key={child.id}
                          className="ml-6 flex items-center gap-3 rounded-md border border-line bg-canvas px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-13 text-ink">{child.name}</div>
                          </div>
                          <TickBox
                            state={cellState(child, date, childDone, today)}
                            size="day"
                            disabled={!online}
                            label={`${child.name}, ${formatLongDay(date)}, ${childDone ? 'done' : 'not done'}`}
                            onClick={() => onToggle(child, date)}
                          />
                          <span className="min-w-12 flex-1 text-right text-13 text-muted">
                            {childStreak} day
                            {childStreak === 1 ? '' : 's'}
                          </span>
                        </li>
                      )
                    })}
                  </Fragment>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
