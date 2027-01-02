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

const WEEK_BG = [
  'bg-week-blue/14',
  'bg-week-rose/14',
  'bg-week-teal/14',
  'bg-week-sand/14',
  'bg-week-sage/14',
]

const NAME_CELL =
  'sticky left-0 z-10 w-48 min-w-48 border-b border-r border-line bg-surface px-4 py-1.5 text-left font-normal transition-colors group-hover/row:bg-surface-subtle'

type MonthGridProps = {
  month: string
  today: string
  habits: Habit[]
  childrenByParent: Map<string, Habit[]>
  categories: Category[]
  ticked: ReadonlySet<string>
  online: boolean
  onToggle: (habit: Habit, periodStart: string) => void
}

function rowCells(container: HTMLElement, row: number) {
  return Array.from(container.querySelectorAll<HTMLElement>(`[data-cell^="${row}-"]`))
    .map((element) => ({
      element,
      col: Number((element.dataset.cell ?? '').split('-')[1]),
    }))
    .sort((a, b) => a.col - b.col)
}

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

  const dayPercent = days.map((day) => {
    const eligible = shown.filter((habit) => isEligible(habit, day, today))
    if (eligible.length === 0) return null
    const done = eligible.filter((habit) =>
      isDoneForDay(habit, day, ticked, childrenByParent.get(habit.id) ?? []),
    ).length
    return Math.round((done / eligible.length) * 100)
  })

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
            'border-b border-line p-1 text-center transition-colors group-hover/row:bg-surface-subtle',
            isToday ? 'bg-accent/[0.08] ring-1 ring-inset ring-accent/40' : '',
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
      className="thin-scroll relative max-h-[72dvh] overflow-auto rounded-2xl border border-line bg-surface elev-sm"
    >
      <table className="w-full border-separate border-spacing-0 text-13">
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 top-0 z-30 w-48 min-w-48 border-b border-r border-line bg-surface px-4 py-3 text-left font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase"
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
                    'sticky top-0 z-20 min-w-9 border-b border-line bg-surface px-1 py-2 text-center font-normal',
                    isToday ? 'ring-1 ring-inset ring-accent/60' : '',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 ${WEEK_BG[weekIndex(day)]}`}
                  />
                  <span
                    className={`relative block font-mono text-12 font-semibold ${
                      isToday ? 'text-accent' : 'text-ink'
                    }`}
                  >
                    {dayOfMonth(day)}
                  </span>
                  <span className="relative block font-mono text-[10px] text-muted uppercase">
                    {weekdayLetter(day)}
                  </span>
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
                    className="sticky left-0 z-10 border-b border-r border-line bg-surface-subtle px-3 py-1.5 text-left"
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      aria-expanded={!isCollapsed}
                      className="flex items-center gap-1.5 rounded-md px-1 py-0.5 font-mono text-11 font-semibold tracking-[0.1em] text-muted uppercase transition-colors duration-150 hover:text-ink"
                    >
                      {isCollapsed ? (
                        <ChevronRight aria-hidden="true" size={13} strokeWidth={2} />
                      ) : (
                        <ChevronDown aria-hidden="true" size={13} strokeWidth={2} />
                      )}
                      {group.title}
                    </button>
                  </th>
                  <td colSpan={days.length} className="border-b border-line bg-surface-subtle" />
                </tr>
                {!isCollapsed &&
                  group.habits.map((habit) => {
                    const subItems = (childrenByParent.get(habit.id) ?? []).filter((child) =>
                      appearsInMonth(child, start, end),
                    )
                    const row = rows.indexOf(habit)
                    return (
                      <Fragment key={habit.id}>
                        <tr className="group/row">
                          <th scope="row" className={NAME_CELL}>
                            <span className="block max-w-40 truncate text-14 font-medium text-ink">
                              {habit.name}
                            </span>
                          </th>
                          {periodCells(habit, subItems, row)}
                        </tr>
                        {subItems.map((child) => (
                          <tr key={child.id} className="group/row">
                            <th scope="row" className={NAME_CELL}>
                              <span className="block max-w-36 truncate pl-5 text-13 text-muted">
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
              className="sticky bottom-0 left-0 z-20 border-r border-line bg-surface-subtle px-4 py-2.5 text-left font-mono text-11 font-semibold tracking-[0.1em] text-subtle uppercase"
            >
              Daily %
            </th>
            {days.map((day, col) => (
              <td
                key={day}
                data-today={day === today ? 'true' : undefined}
                className={[
                  'sticky bottom-0 z-10 bg-surface-subtle px-1 py-2.5 text-center font-mono text-[11px]',
                  day === today
                    ? 'bg-accent/10 font-bold text-accent ring-1 ring-inset ring-accent/40'
                    : 'text-muted',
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
