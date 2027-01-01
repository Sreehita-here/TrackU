import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { Category, Habit } from '../../lib/types'
import { dayOfMonth, monthDays, monthEnd, monthStart, weekIndex, weekdayLetter } from '../../lib/dates'
import {
  appearsInMonth,
  cellState,
  isDoneForDay,
  isEligible,
  periodLabel,
  periodSpans,
  periodStartFor,
} from '../../lib/ticks'
import TickBox from './TickBox'

const UNCATEGORISED = '__uncategorised__'

/** Days 1-7 get the first tint, 8-14 the second, and so on (section 7.2). */
const WEEK_BG = [
  'bg-week-blue/15',
  'bg-week-rose/15',
  'bg-week-teal/15',
  'bg-week-sand/15',
  'bg-week-sage/15',
]

const NAME_CELL =
  'sticky left-0 z-10 w-40 min-w-40 border-b border-line bg-surface px-3 py-1 text-left font-normal'

type MonthGridProps = {
  month: string
  today: string
  habits: Habit[]
  /** The sub-items of each habit, keyed by the habit's id. */
  childrenByParent: Map<string, Habit[]>
  categories: Category[]
  ticked: ReadonlySet<string>
  online: boolean
  /** Called with the habit and the first day of the period being ticked. */
  onToggle: (habit: Habit, periodStart: string) => void
}

/** Every box in one row, left to right, with the column it starts at. */
function rowCells(container: HTMLElement, row: number) {
  return Array.from(container.querySelectorAll<HTMLElement>(`[data-cell^="${row}-"]`))
    .map((element) => ({
      element,
      col: Number((element.dataset.cell ?? '').split('-')[1]),
    }))
    .sort((a, b) => a.col - b.col)
}

/**
 * The laptop view (section 7.2): one row per habit, one column per date, with
 * week tints, collapsible category headings, today outlined and scrolled into
 * view, and a bottom row of each day's percentage.
 *
 * A habit with a weekly, monthly or custom tracker draws one box per period,
 * stretched across the dates that period covers.
 */
export default function MonthGrid({
  month,
  today,
  habits,
  childrenByParent,
  categories,
  ticked,
  online,
  onToggle,
}: MonthGridProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())

  const days = useMemo(() => monthDays(month), [month])
  const start = monthStart(month)
  const end = monthEnd(month)

  const shown = useMemo(
    () => habits.filter((habit) => appearsInMonth(habit, start, end)),
    [habits, start, end],
  )

  const groups = useMemo(() => {
    const uncategorised = shown.filter(
      (habit) => !categories.some((category) => category.id === habit.category_id),
    )
    return [
      ...categories.map((category) => ({
        key: category.id,
        title: category.name,
        habits: shown.filter((habit) => habit.category_id === category.id),
      })),
      { key: UNCATEGORISED, title: 'Uncategorised', habits: uncategorised },
    ].filter((group) => group.habits.length > 0)
  }, [shown, categories])

  // One continuous row number per visible habit, so the arrow keys can find
  // the cell above and below even with a category collapsed. A habit's
  // sub-items sit right below it and get their own row numbers.
  const rows = useMemo(() => {
    const list: Habit[] = []
    for (const group of groups) {
      if (collapsed.has(group.key)) continue
      for (const habit of group.habits) {
        list.push(habit)
        const subItems = childrenByParent.get(habit.id) ?? []
        list.push(...subItems.filter((child) => appearsInMonth(child, start, end)))
      }
    }
    return list
  }, [groups, collapsed, childrenByParent, start, end])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const cell = container.querySelector<HTMLElement>('[data-today]')
    if (!cell) return
    container.scrollLeft = Math.max(
      0,
      cell.offsetLeft - container.clientWidth / 2 + cell.clientWidth / 2,
    )
  }, [month, today, rows.length])

  // Each column shows how many of the habits due that day are ticked. A habit
  // counts as done when its own box is ticked or any of its sub-items is.
  const dayPercent = days.map((day) => {
    const eligible = shown.filter((habit) => isEligible(habit, day, today))
    if (eligible.length === 0) return null
    const done = eligible.filter((habit) =>
      isDoneForDay(habit, day, ticked, childrenByParent.get(habit.id) ?? []),
    ).length
    return Math.round((done / eligible.length) * 100)
  })

  /** The boxes for one habit row: one per period, stretched over its days. */
  function periodCells(habit: Habit, subItems: Habit[], row: number) {
    return periodSpans(habit, days).map((span) => {
      const first = span.days[0]
      const period = periodStartFor(habit, first)
      const isDone = isDoneForDay(habit, first, ticked, subItems)
      const isToday = span.days.includes(today)
      return (
        <td
          key={first}
          colSpan={span.days.length}
          data-today={isToday ? 'true' : undefined}
          className={[
            'border-b border-line p-0.5 text-center',
            isToday ? 'bg-accent/10 outline outline-1 -outline-offset-1 outline-accent' : '',
          ].join(' ')}
        >
          <TickBox
            state={cellState(habit, first, isDone, today)}
            size="grid"
            disabled={!online}
            label={`${habit.name}, ${periodLabel(habit, period)}, ${isDone ? 'done' : 'not done'}`}
            row={row}
            col={span.start}
            onClick={() => onToggle(habit, period)}
          />
        </td>
      )
    })
  }

  function toggleGroup(key: string) {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function moveWithArrowKeys(event: KeyboardEvent<HTMLDivElement>) {
    const cell = (event.target as HTMLElement).dataset.cell
    const container = containerRef.current
    if (!cell || !container) return
    const [rowText, colText] = cell.split('-')
    const row = Number(rowText)
    const col = Number(colText)
    let next: HTMLElement | undefined
    if (event.key === 'ArrowLeft') {
      next = rowCells(container, row)
        .filter((item) => item.col < col)
        .pop()?.element
    } else if (event.key === 'ArrowRight') {
      next = rowCells(container, row).find((item) => item.col > col)?.element
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const target = row + (event.key === 'ArrowUp' ? -1 : 1)
      // A wide period box covers several columns, so pick the box that covers
      // this column: the last one starting at or before it.
      next = rowCells(container, target)
        .filter((item) => item.col <= col)
        .pop()?.element
    } else {
      return
    }
    if (next) {
      event.preventDefault()
      next.focus()
    }
  }

  return (
    <div
      ref={containerRef}
      onKeyDown={moveWithArrowKeys}
      className="thin-scroll relative max-h-[70dvh] overflow-auto rounded-md border border-line bg-surface"
    >
      <table className="border-separate border-spacing-0 text-13">
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 top-0 z-30 w-40 min-w-40 border-b border-line bg-surface px-3 py-2 text-left font-medium text-muted"
            >
              Habit
            </th>
            {days.map((day) => {
              const isToday = day === today
              return (
                <th
                  key={day}
                  scope="col"
                  data-today={isToday ? 'true' : undefined}
                  className={[
                    'sticky top-0 z-20 border-b border-line bg-surface px-1 py-1 text-center font-normal',
                    isToday ? 'outline outline-1 -outline-offset-1 outline-accent' : '',
                  ].join(' ')}
                >
                  {/* The tint sits on its own layer so the header stays opaque
                      and rows scrolling underneath can never show through. */}
                  <span aria-hidden="true" className={`absolute inset-0 ${WEEK_BG[weekIndex(day)]}`} />
                  <span className="relative block text-ink">{dayOfMonth(day)}</span>
                  <span className="relative block text-muted">{weekdayLetter(day)}</span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const isCollapsed = collapsed.has(group.key)
            return (
              <Fragment key={group.key}>
                <tr>
                  <th
                    scope="rowgroup"
                    className="sticky left-0 z-10 border-b border-line bg-canvas px-2 py-1 text-left font-medium text-muted"
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      aria-expanded={!isCollapsed}
                      className="flex items-center gap-1.5 rounded-md px-1 py-0.5 text-13 font-medium tracking-wider text-muted uppercase transition-colors duration-150 hover:text-ink"
                    >
                      {isCollapsed ? (
                        <ChevronRight aria-hidden="true" size={14} strokeWidth={1.5} />
                      ) : (
                        <ChevronDown aria-hidden="true" size={14} strokeWidth={1.5} />
                      )}
                      {group.title}
                    </button>
                  </th>
                  <td colSpan={days.length} className="border-b border-line bg-canvas" />
                </tr>
                {!isCollapsed &&
                  group.habits.map((habit) => {
                    const subItems = (childrenByParent.get(habit.id) ?? []).filter((child) =>
                      appearsInMonth(child, start, end),
                    )
                    const row = rows.indexOf(habit)
                    return (
                      <Fragment key={habit.id}>
                        <tr>
                          <th scope="row" className={NAME_CELL}>
                            <span className="block max-w-36 truncate">{habit.name}</span>
                          </th>
                          {periodCells(habit, subItems, row)}
                        </tr>
                        {subItems.map((child) => (
                          <tr key={child.id}>
                            <th scope="row" className={NAME_CELL}>
                              <span className="block max-w-32 truncate pl-6 text-muted">
                                {child.name}
                              </span>
                            </th>
                            {periodCells(child, [], rows.indexOf(child))}
                          </tr>
                        ))}
                      </Fragment>
                    )
                  })}
              </Fragment>
            )
          })}
          <tr>
            <th
              scope="row"
              className="sticky left-0 z-10 border-b border-line bg-surface px-3 py-1 text-left font-normal text-muted"
            >
              Day
            </th>
            {days.map((day, col) => (
              <td
                key={day}
                data-today={day === today ? 'true' : undefined}
                className={[
                  'border-b border-line px-1 py-1 text-center text-muted',
                  day === today
                    ? 'bg-accent/10 font-medium text-ink outline outline-1 -outline-offset-1 outline-accent'
                    : '',
                ].join(' ')}
              >
                {dayPercent[col] === null ? '–' : `${dayPercent[col]}%`}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
