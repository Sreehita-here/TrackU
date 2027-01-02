import { motion } from 'framer-motion'
import { formatMonth } from '../../lib/dates'
import { EASE_OUT_EXPO } from '../ui/MotionPrimitives'
import Panel from './Panel'

export type HistoryPoint = {
  month: string
  done: number
  eligible: number
  percent: number | null
}

type HistoryProps = {
  points: HistoryPoint[]
  selected: string
  onSelect: (month: string) => void
}

export default function History({ points, selected, onSelect }: HistoryProps) {
  const first = points[0]
  const last = points[points.length - 1]
  const range =
    first && last ? `${formatMonth(first.month)} – ${formatMonth(last.month)}` : undefined

  return (
    <Panel title="12-Month History" hint={range}>
      <div className="flex items-end gap-1.5 pt-2 wide:gap-2.5">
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
              className="group flex min-w-0 flex-1 flex-col items-center gap-2"
            >
              <span
                className={`hidden font-mono text-11 wide:block ${
                  isSelected ? 'font-bold text-accent' : 'text-subtle group-hover:text-ink'
                }`}
              >
                {point.percent === null ? '–' : `${point.percent}%`}
              </span>
              <span
                className={`flex h-28 w-full items-end overflow-hidden rounded-lg bg-canvas-deep transition-all ${
                  isSelected ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''
                }`}
              >
                <motion.span
                  initial={{ height: 0 }}
                  animate={{ height: `${point.percent ?? 0}%` }}
                  transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                  className={`w-full rounded-t-md transition-colors ${
                    isSelected ? 'glow-soft bg-accent' : 'bg-accent/45 group-hover:bg-accent/80'
                  }`}
                />
              </span>
              <span
                className={`font-mono text-11 ${
                  isSelected ? 'font-bold text-ink' : 'text-muted group-hover:text-ink'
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
