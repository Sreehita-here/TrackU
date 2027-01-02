import { motion } from 'framer-motion'
import { Calendar, CheckCircle2, Target } from 'lucide-react'
import { percentOf, type Totals } from '../../lib/stats'
import { EASE_OUT_EXPO, TiltCard } from '../ui/MotionPrimitives'

type SummaryProps = {
  monthName: string
  month: Totals
  today: Totals
}

function rate(totals: Totals): string {
  const percent = percentOf(totals)
  return percent === null ? '–' : `${percent}%`
}

/** Bento-style KPI summary cards: Month rate, Completed count, and Today. */
export default function Summary({ monthName, month, today }: SummaryProps) {
  const monthPercent = percentOf(month)
  const todayPercent = percentOf(today)

  return (
    <dl className="grid gap-4 wide:grid-cols-3">
      <TiltCard intensity={3} className="rounded-2xl border border-line bg-surface p-5 elev-sm">
        <div className="relative flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <dt className="font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase">
              {monthName}
            </dt>
            <Calendar aria-hidden="true" size={15} className="text-accent" />
          </div>
          <dd className="font-mono text-32 font-bold tracking-tight text-ink">{rate(month)}</dd>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas-deep">
            <motion.div
              className="glow-soft h-full rounded-full bg-accent"
              initial={{ width: 0 }}
              animate={{ width: `${monthPercent ?? 0}%` }}
              transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            />
          </div>
        </div>
      </TiltCard>

      <TiltCard intensity={3} className="rounded-2xl border border-line bg-surface p-5 elev-sm">
        <div className="relative flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <dt className="font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase">
              Completed
            </dt>
            <CheckCircle2 aria-hidden="true" size={15} className="text-accent" />
          </div>
          <dd className="font-mono text-32 font-bold tracking-tight text-ink">
            {month.done}
            <span className="text-15 font-medium text-subtle"> / {month.eligible}</span>
          </dd>
          <span className="text-12 text-muted">habit-days completed this month</span>
        </div>
      </TiltCard>

      <TiltCard intensity={3} className="rounded-2xl border border-line bg-surface p-5 elev-sm">
        <div className="relative flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <dt className="font-mono text-11 font-semibold tracking-[0.12em] text-subtle uppercase">
              Today
            </dt>
            <Target aria-hidden="true" size={15} className="text-accent" />
          </div>
          <dd className="font-mono text-32 font-bold tracking-tight text-ink">{rate(today)}</dd>
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas-deep">
              <motion.div
                className="glow-soft h-full rounded-full bg-accent"
                initial={{ width: 0 }}
                animate={{ width: `${todayPercent ?? 0}%` }}
                transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
              />
            </div>
            <span className="shrink-0 font-mono text-11 text-muted">
              {today.eligible === 0 ? 'none due' : `${today.done}/${today.eligible}`}
            </span>
          </div>
        </div>
      </TiltCard>
    </dl>
  )
}
