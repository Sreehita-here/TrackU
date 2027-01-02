import { motion } from 'framer-motion'
import Panel from './Panel'
import { useTheme } from '../../hooks/useTheme'
import { EASE_OUT_EXPO } from '../ui/MotionPrimitives'
import { tintFor } from './palette'

export type RingPoint = {
  index: number
  label: string
  percent: number | null
  done: number
  eligible: number
}

function Ring({ percent, tint }: { percent: number | null; tint: string }) {
  const size = 84
  const stroke = 6
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const targetOffset = percent === null ? circumference : circumference * (1 - percent / 100)

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="text-canvas-deep"
        aria-hidden="true"
      >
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
            <motion.circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={tint}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: targetOffset }}
              transition={{ duration: 0.75, ease: EASE_OUT_EXPO }}
            />
          )}
        </g>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-14 font-bold text-ink">
        {percent === null ? '–' : `${percent}%`}
      </span>
    </div>
  )
}

export default function Rings({ rings }: { rings: RingPoint[] }) {
  const { resolved } = useTheme()

  return (
    <Panel title="Weekly Rhythm" hint="Each block of days">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 wide:grid-cols-5">
        {rings.map((ring) => (
          <div
            key={ring.index}
            className="flex flex-col items-center gap-2.5 rounded-xl border border-line/60 bg-surface-subtle p-3.5 transition-colors hover:border-line-strong"
          >
            <Ring percent={ring.percent} tint={tintFor(ring.index, resolved)} />
            <div className="text-center">
              <div className="font-mono text-12 font-semibold text-ink">Days {ring.label}</div>
              <div className="font-mono text-11 text-muted">
                {ring.eligible === 0 ? 'nothing due' : `${ring.done} of ${ring.eligible}`}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}
