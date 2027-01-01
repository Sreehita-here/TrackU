import { formatMonth } from '../../lib/dates'
import Panel from './Panel'

/** One month's rate, for the twelve-bar history (section 8.2). */
export type HistoryPoint = {
  month: string
  done: number
  eligible: number
  /** A whole number, or null when nothing was due that month. */
  percent: number | null
}

type HistoryProps = {
  /** Twelve months, oldest first, ending with the month on screen. */
  points: HistoryPoint[]
  /** The month being shown, so its bar can be marked. */
  selected: string
  onSelect: (month: string) => void
}

/** The last twelve months; click a bar to open that month (section 8.2). */
export default function History({ points, selected, onSelect }: HistoryProps) {
  const first = points[0]
  const last = points[points.length - 1]
  const range = first && last ? `${formatMonth(first.month)} – ${formatMonth(last.month)}` : undefined

  return (
    <Panel title="History" hint={range}>
      <div className="flex items-end gap-1.5">
        {points.map((point) => {
          const isSelected = point.month === selected
          return (
            <button
              key={point.month}
              type="button"
              onClick={() => onSelect(point.month)}
              aria-pressed={isSelected}
              title={`${formatMonth(point.month)} — ${
                point.percent === null ? 'nothing due' : `${point.percent}%`
              }`}
              className="group flex min-w-0 flex-1 flex-col items-center gap-1.5"
            >
              <span
                className={`hidden text-13 tabular-nums wide:block ${
                  isSelected ? 'text-ink' : 'text-muted'
                }`}
              >
                {point.percent === null ? '–' : `${point.percent}%`}
              </span>
              <span
                className={`flex h-24 w-full items-end overflow-hidden rounded-sm bg-line ${
                  isSelected ? 'ring-1 ring-accent' : ''
                }`}
              >
                <span
                  className={`w-full rounded-sm ${
                    isSelected ? 'glow-soft bg-accent' : 'bg-accent/50 group-hover:bg-accent'
                  }`}
                  style={{ height: `${point.percent ?? 0}%` }}
                />
              </span>
              <span
                className={`text-13 ${
                  isSelected ? 'font-medium text-ink' : 'text-muted group-hover:text-ink'
                }`}
              >
                {formatMonth(point.month).slice(0, 3)}
              </span>
            </button>
          )
        })}
      </div>
    </Panel>
  )
}
