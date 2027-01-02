import { useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { periodUnit } from '../../lib/ticks'
import { sortRows, type HabitRow, type SortKey } from '../../lib/stats'
import Panel from './Panel'

const UNIT_LETTER: Record<string, string> = { day: 'd', week: 'w', month: 'm', period: 'p' }

type Column = {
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
  'inline-flex items-center gap-1 font-mono text-11 font-semibold tracking-[0.1em] text-subtle uppercase transition-colors duration-150 hover:text-ink'

export default function HabitTable({ rows }: { rows: HabitRow[] }) {
  const [key, setKey] = useState<SortKey>('percent')
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc')

  function sortBy(next: SortKey) {
    if (next === key) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setKey(next)
    setDirection(next === 'name' || next === 'category' ? 'asc' : 'desc')
  }

  const ordered = sortRows(rows, key, direction)

  return (
    <Panel title="Habit Breakdown" hint="Click a heading to sort">
      {rows.length === 0 ? (
        <p className="text-13 text-muted">No habits were due this month.</p>
      ) : (
        <>
          <div className="thin-scroll overflow-x-auto">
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
                        className={column.numeric ? 'px-3 pb-3 text-right' : 'px-3 pb-3 text-left'}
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
                                <ArrowUp aria-hidden="true" size={12} strokeWidth={2.2} />
                              ) : (
                                <ArrowDown aria-hidden="true" size={12} strokeWidth={2.2} />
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
                  <tr
                    key={row.habit.id}
                    className="border-t border-line transition-colors hover:bg-surface-subtle"
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink">{row.habit.name}</span>
                        {row.archived && (
                          <span className="rounded-full border border-line bg-canvas px-2 py-0.5 font-mono text-[10px] text-muted">
                            Archived
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-muted">{row.category ?? '–'}</td>
                    <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-ink">
                      {row.totals.done}
                      <span className="text-subtle"> / {row.totals.eligible}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold whitespace-nowrap text-ink">
                      {row.percent === null ? '–' : `${row.percent}%`}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-canvas-deep">
                        <div
                          className="glow-soft h-full rounded-full bg-accent transition-[width] duration-500"
                          style={{ width: `${row.percent ?? 0}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-ink">
                      {row.current}
                      <span className="text-subtle">{UNIT_LETTER[periodUnit(row.habit)]}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-ink">
                      {row.longest}
                      <span className="text-subtle">{UNIT_LETTER[periodUnit(row.habit)]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="font-mono text-11 text-subtle">
            Units: d = day · w = week · m = month · p = custom period
          </p>
        </>
      )}
    </Panel>
  )
}
