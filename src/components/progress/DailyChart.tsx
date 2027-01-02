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

export type DayPoint = {
  day: string
  done: number
  eligible: number
  percent: number | null
}

function TooltipCard({ active, payload }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0].payload as DayPoint
  return (
    <div className="rounded-xl border border-line bg-surface-elevated px-3 py-2 elev-md">
      <div className="font-mono text-12 font-semibold text-ink">{formatDay(point.day)}</div>
      <div className="font-mono text-11 text-muted">
        {point.eligible === 0
          ? 'nothing due'
          : `${point.done} of ${point.eligible} (${point.percent ?? 0}%)`}
      </div>
    </div>
  )
}

export default function DailyChart({ points }: { points: DayPoint[] }) {
  const { resolved } = useTheme()
  const axis = AXIS[resolved]
  const grid = GRID[resolved]

  return (
    <Panel title="Daily Completion" hint="Each day of the month">
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="day"
              tickFormatter={(day: string) => String(dayOfMonth(day))}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              tick={{ fontSize: 11, fill: axis, fontFamily: 'JetBrains Mono, monospace' }}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 50, 100]}
              tickFormatter={(value: number) => `${value}%`}
              tickLine={false}
              axisLine={false}
              width={42}
              tick={{ fontSize: 11, fill: axis, fontFamily: 'JetBrains Mono, monospace' }}
            />
            <Tooltip content={TooltipCard} cursor={{ fill: grid, fillOpacity: 0.4 }} />
            <Bar dataKey="percent" radius={[6, 6, 0, 0]} maxBarSize={24}>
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
