import { useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { periodUnit } from '../../lib/ticks'
import { sortRows, type HabitRow, type SortKey } from '../../lib/stats'
import Panel from './Panel'

/** The short mark for a habit's streak unit, explained under the table. */
const UNIT_LETTER: Record<string, string> = { day: 'd', week: 'w', month: 'm', period: 'p' }

type Column = {
  /** The sort this heading applies, or null for the bar, which is not sortable. */
  key: SortKey | null
  label: string
  numeric?: boolean
}

const COLUMNS: Column[] = [
  { key: 'name', label: 'Habit' },
  { key: 'category', label: 'Category' },
  { key: 'done', label: 'Done', numeric: true },
  { key: 'percent', label: '%', numeric: true },
  { key: null, label: 'Bar' },
  { key: 'current', label: 'Current', numeric: true },
  { key: 'longest', label: 'Longest', numeric: true },
]

const HEADING =
  'inline-flex items-center gap-1 text-13 tracking-wider text-muted uppercase transition-colors duration-150 hover:text-ink'

/** The month's habits with their numbers, sortable by any heading (section 8.2). */
export default function HabitTable({ rows }: { rows: HabitRow[] }) {
  const [key, setKey] = useState<SortKey>('percent')
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc')

  function sortBy(next: SortKey) {
    if (next === key) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setKey(next)
    // Names and categories read best A-Z; the numbers read best biggest-first.
    setDirection(next === 'name' || next === 'category' ? 'asc' : 'desc')
  }

  const ordered = sortRows(rows, key, direction)

  return (
    <Panel title="Habits" hint="Click a heading to sort">
      {rows.length === 0 ? (
        <p className="text-13 text-muted">No habits were due this month.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-13">
              <thead>
                <tr>
                  {COLUMNS.map((column) => {
                    const sortKey = column.key
                    return (
                      <th
                        key={column.label}
                        scope="col"
                        aria-sort={
                          sortKey !== null && sortKey === key
                            ? direction === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                        }
                        className={column.numeric ? 'px-3 pb-2 text-right' : 'px-3 pb-2 text-left'}
                      >
                        {sortKey === null ? (
                          <span className="sr-only">Progress</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => sortBy(sortKey)}
                            className={HEADING}
                          >
                            {column.label}
                            {sortKey === key &&
                              (direction === 'asc' ? (
                                <ArrowUp aria-hidden="true" size={12} strokeWidth={2} />
                              ) : (
                                <ArrowDown aria-hidden="true" size={12} strokeWidth={2} />
                              ))}
                          </button>
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {ordered.map((row) => (
                  <tr key={row.habit.id} className="border-t border-line">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink">{row.habit.name}</span>
                        {row.archived && (
                          <span className="rounded-sm border border-line px-1.5 py-0.5 text-13 text-muted">
                            Archived
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-muted">{row.category ?? '–'}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap text-ink tabular-nums">
                      {row.totals.done}
                      <span className="text-muted"> / {row.totals.eligible}</span>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap text-ink tabular-nums">
                      {row.percent === null ? '–' : `${row.percent}%`}
                    </td>
                    <td className="px-3 py-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line">
                        <div
                          className="glow-soft h-full rounded-full bg-accent"
                          style={{ width: `${row.percent ?? 0}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap text-ink tabular-nums">
                      {row.current}
                      <span className="text-muted">{UNIT_LETTER[periodUnit(row.habit)]}</span>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap text-ink tabular-nums">
                      {row.longest}
                      <span className="text-muted">{UNIT_LETTER[periodUnit(row.habit)]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-13 text-muted">
            Streaks count in each habit&apos;s own unit — d = day, w = week, m = month, p = period.
          </p>
        </>
      )}
    </Panel>
  )
}
