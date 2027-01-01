import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { dayOfMonth, formatDay, weekIndex } from '../../lib/dates'
import { useTheme } from '../../hooks/useTheme'
import Panel from './Panel'
import { AXIS, GRID, tintFor } from './palette'

/** One bar: a day of the month and how much of it was done (section 8.1). */
export type DayPoint = {
  day: string
  done: number
  eligible: number
  /** A whole number, or null when nothing was due that day. */
  percent: number | null
}

function TooltipCard({ active, payload }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0].payload as DayPoint
  return (
    <div className="rounded-md border border-line bg-surface px-2.5 py-1.5">
      <div className="text-13 text-ink">{formatDay(point.day)}</div>
      <div className="text-13 text-muted">
        {point.eligible === 0 ? 'nothing due' : `${point.done} of ${point.eligible}`}
      </div>
    </div>
  )
}

/** One bar per day of the month, tinted by the week it falls in (section 8.2). */
export default function DailyChart({ points }: { points: DayPoint[] }) {
  const { resolved } = useTheme()
  const axis = AXIS[resolved]
  const grid = GRID[resolved]

  return (
    <Panel title="Daily" hint="Each day of the month">
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="day"
              tickFormatter={(day: string) => String(dayOfMonth(day))}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              tick={{ fontSize: 12, fill: axis }}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 50, 100]}
              tickFormatter={(value: number) => `${value}%`}
              tickLine={false}
              axisLine={false}
              width={40}
              tick={{ fontSize: 12, fill: axis }}
            />
            <Tooltip content={TooltipCard} cursor={{ fill: grid, fillOpacity: 0.6 }} />
            <Bar dataKey="percent" radius={[3, 3, 0, 0]}>
              {points.map((point) => (
                <Cell key={point.day} fill={tintFor(weekIndex(point.day), resolved)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}
