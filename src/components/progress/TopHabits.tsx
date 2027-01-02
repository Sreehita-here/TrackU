import { topHabits, type HabitRow } from '../../lib/stats'
import Panel from './Panel'

const LIMIT = 5

export default function TopHabits({ rows }: { rows: HabitRow[] }) {
  const top = topHabits(rows, LIMIT)

  return (
    <Panel title="Top Habits" hint="Best rate this month" className="h-full">
      {top.length === 0 ? (
        <p className="text-13 text-muted">Nothing has been due this month yet.</p>
      ) : (
        <ol className="flex flex-col gap-2.5">
          {top.map((row, index) => (
            <li
              key={row.habit.id}
              className="flex items-center gap-3 rounded-xl border border-line/60 bg-surface-subtle px-3 py-2.5 transition-colors hover:border-line-strong"
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg font-mono text-11 font-bold ${
                  index === 0
                    ? 'bg-accent text-accent-contrast'
                    : 'bg-canvas text-muted'
                }`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-14 font-medium text-ink">
                  {row.parentName && <span className="text-subtle">{row.parentName} › </span>}
                  {row.habit.name}
                </div>
                <div className="font-mono text-11 text-subtle">
                  {row.totals.done} / {row.totals.eligible} completed
                </div>
              </div>
              <span className="shrink-0 font-mono text-14 font-bold text-accent">
                {row.percent}%
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
