import { Fragment, useMemo } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react'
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
import { EASE_OUT_EXPO } from '../ui/MotionPrimitives'
import TickBox from './TickBox'

const UNCATEGORISED = '__uncategorised__'

type TodayListProps = {
  date: string
  today: string
  habits: Habit[]
  childrenByParent: Map<string, Habit[]>
  categories: Category[]
  ticked: ReadonlySet<string>
  online: boolean
  onToggle: (habit: Habit, periodStart: string) => void
  onPrev: () => void
  onNext: () => void
}

const ARROW_CLASS =
  'grid h-9 w-9 place-items-center rounded-xl border border-line bg-canvas text-muted transition-colors duration-150 hover:border-accent/40 hover:text-accent disabled:opacity-30'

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

  const started = habits.filter((habit) => isEligible(habit, date, today))
  const done = started.filter((habit) =>
    isDoneForDay(habit, date, ticked, childrenByParent.get(habit.id) ?? []),
  ).length
  const share = started.length === 0 ? 0 : done / started.length
  const percent = Math.round(share * 100)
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
    <div className="flex flex-col gap-5">
      {/* Elevated Day Progress Card */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 elev-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              aria-label="Previous day"
              onClick={onPrev}
              className={ARROW_CLASS}
            >
              <ChevronLeft aria-hidden="true" size={17} strokeWidth={2} />
            </motion.button>
            <div className="flex flex-col">
              <span className="font-display text-15 font-bold text-ink">
                {formatLongDay(date)}
              </span>
              <span className="font-mono text-12 text-muted">
                {done} of {started.length} completed
              </span>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              aria-label="Next day"
              onClick={onNext}
              disabled={!canGoNext}
              className={ARROW_CLASS}
            >
              <ChevronRight aria-hidden="true" size={17} strokeWidth={2} />
            </motion.button>
          </div>

          <span className="font-mono text-24 font-bold text-accent">{percent}%</span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-canvas-deep">
          <motion.div
            className="glow-soft h-full rounded-full bg-accent"
            initial={false}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
          />
        </div>
      </div>

      {started.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-10 text-center">
          <p className="text-14 text-muted">Nothing to tick on this day.</p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.key} className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 px-1 font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent/70" />
              {group.title}
            </h2>
            <ul className="flex flex-col gap-2">
              {group.habits.map((habit) => {
                const period = periodStartFor(habit, date)
                const subItems = childrenByParent.get(habit.id) ?? []
                const isDone = isDoneForDay(habit, date, ticked, subItems)
                const state = cellState(habit, date, isDone, today)
                const streak = streaks.get(habit.id) ?? 0
                const unit = periodUnit(habit)
                const periodText = habit.tracker_type === 'daily' ? null : periodLabel(habit, period)
                const shownChildren = subItems.filter((child) => isEligible(child, date, today))
                return (
                  <Fragment key={habit.id}>
                    <li
                      className={`flex items-center gap-3.5 rounded-2xl border px-3.5 py-3 transition-all duration-150 elev-xs ${
                        isDone
                          ? 'border-accent/30 bg-accent/[0.04]'
                          : 'border-line bg-surface hover:border-line-strong'
                      }`}
                    >
                      <TickBox
                        state={state}
                        size="day"
                        disabled={!online}
                        label={`${habit.name}, ${periodLabel(habit, period)}, ${isDone ? 'done' : 'not done'}`}
                        onClick={() => onToggle(habit, period)}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-15 font-medium transition-colors ${
                            isDone ? 'text-muted' : 'text-ink'
                          }`}
                        >
                          {habit.name}
                        </div>
                        {periodText && (
                          <div className="font-mono text-12 text-subtle">{periodText}</div>
                        )}
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-12 ${
                          streak > 0
                            ? 'bg-accent/10 font-semibold text-accent'
                            : 'bg-canvas text-subtle'
                        }`}
                      >
                        {streak > 0 && <Flame aria-hidden="true" size={12} strokeWidth={2} />}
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
                          className="ml-6 flex items-center gap-3 rounded-xl border border-line bg-surface-subtle px-3 py-2.5"
                        >
                          <TickBox
                            state={cellState(child, date, childDone, today)}
                            size="day"
                            disabled={!online}
                            label={`${child.name}, ${formatLongDay(date)}, ${childDone ? 'done' : 'not done'}`}
                            onClick={() => onToggle(child, date)}
                          />
                          <div className="min-w-0 flex-1 truncate text-14 text-ink">
                            {child.name}
                          </div>
                          <span className="shrink-0 font-mono text-12 text-muted">
                            {childStreak} {childStreak === 1 ? 'day' : 'days'}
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
