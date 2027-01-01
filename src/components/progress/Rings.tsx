import Panel from './Panel'
import { useTheme } from '../../hooks/useTheme'
import { tintFor } from './palette'

/** One block of days of the month, with how much of it was done. */
export type RingPoint = {
  index: number
  /** The days it covers, for example "1–7". */
  label: string
  percent: number | null
  done: number
  eligible: number
}

function Ring({ percent, tint }: { percent: number | null; tint: string }) {
  const size = 76
  const stroke = 4
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const filled = percent === null ? 0 : (percent / 100) * circumference

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="text-line"
        aria-hidden="true"
      >
        {/* Turned a quarter so the arc starts at the top and runs clockwise. */}
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
          />
          {percent !== null && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={tint}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${filled} ${circumference - filled}`}
            />
          )}
        </g>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-15 font-medium text-ink">
        {percent === null ? '–' : `${percent}%`}
      </span>
    </div>
  )
}

/** One ring per week of the month, in the week tints the grid uses (§8.2). */
export default function Rings({ rings }: { rings: RingPoint[] }) {
  const { resolved } = useTheme()

  return (
    <Panel title="Weeks" hint="Each block of days in the month">
      <div className="grid grid-cols-3 gap-y-4 wide:grid-cols-5">
        {rings.map((ring) => (
          <div key={ring.index} className="flex flex-col items-center gap-2">
            <Ring percent={ring.percent} tint={tintFor(ring.index, resolved)} />
            <div className="text-center">
              <div className="text-13 text-ink">{ring.label}</div>
              <div className="text-13 text-muted">
                {ring.eligible === 0 ? 'nothing due' : `${ring.done} of ${ring.eligible}`}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}
