import { topHabits, type HabitRow } from '../../lib/stats'
import Panel from './Panel'

/** How many habits the list shows. */
const LIMIT = 5

/** The best rates this month, sub-items included (section 8.2). */
export default function TopHabits({ rows }: { rows: HabitRow[] }) {
  const top = topHabits(rows, LIMIT)

  return (
    <Panel title="Top habits" hint="Best rate this month">
      {top.length === 0 ? (
        <p className="text-13 text-muted">Nothing has been due this month yet.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {top.map((row, index) => (
            <li key={row.habit.id} className="flex items-center gap-3">
              <span className="w-5 text-right text-13 text-muted tabular-nums">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-15 text-ink">
                {row.parentName && <span className="text-muted">{row.parentName} › </span>}
                {row.habit.name}
              </span>
              <span className="text-13 text-muted tabular-nums">
                {row.totals.done} / {row.totals.eligible}
              </span>
              <span className="w-12 text-right text-15 font-medium text-ink tabular-nums">
                {row.percent}%
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
