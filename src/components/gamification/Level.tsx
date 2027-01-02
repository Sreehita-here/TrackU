import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { EASE_OUT_EXPO, TiltCard } from '../ui/MotionPrimitives'
import { levelFor, xpFromTicks } from '../../lib/gamification'

type XpProps = { totalTicks: number }

/** Hero XP & level card for Progress with animated bar and subtle 3D tilt. */
export default function LevelCard({ totalTicks }: XpProps) {
  const xp = xpFromTicks(totalTicks)
  const { level, title, intoLevel, needed, toNext, progress } = levelFor(xp)

  return (
    <TiltCard
      intensity={2.4}
      className="overflow-hidden rounded-2xl border border-line bg-surface p-5 elev-sm wide:p-6"
    >
      <div className="relative flex flex-col gap-5 wide:flex-row wide:items-center wide:gap-6">
        <div className="flex items-center gap-4">
          <div className="glow relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-accent/40 bg-accent/12">
            <span className="glow-text font-mono text-24 font-bold text-accent">{level}</span>
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-11 tracking-[0.12em] text-subtle uppercase">
              Current Rank
            </span>
            <span className="font-display text-20 font-bold tracking-tight text-ink">
              {title}
            </span>
            <span className="font-mono text-12 text-muted">{xp} XP total</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-13 font-medium text-ink">
              Progress to <span className="font-semibold text-accent">Level {level + 1}</span>
            </span>
            <span className="font-mono text-12 text-muted">
              {intoLevel} / {needed} XP
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas-deep">
            <motion.div
              className="glow-soft h-full rounded-full bg-accent"
              initial={{ width: 0 }}
              animate={{ width: `${Math.round(progress * 100)}%` }}
              transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
            />
          </div>

          <span className="font-mono text-12 text-subtle">
            {toNext} XP remaining · {totalTicks} tick{totalTicks === 1 ? '' : 's'} all time
          </span>
        </div>
      </div>
    </TiltCard>
  )
}

/** Compact live XP pill for the Tick page header. */
export function LevelPill({ totalTicks }: XpProps) {
  const xp = xpFromTicks(totalTicks)
  const { level, title } = levelFor(xp)

  return (
    <span
      title={`${xp} XP · ${totalTicks} ticks all time`}
      className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-12 elev-xs"
    >
      <Sparkles aria-hidden="true" size={14} strokeWidth={2} className="text-accent" />
      <span className="font-mono font-semibold text-ink">Lv.{level}</span>
      <span className="hidden text-muted wide:inline">{title}</span>
    </span>
  )
}
