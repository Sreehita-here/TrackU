import { Sparkles } from 'lucide-react'
import Panel from '../progress/Panel'
import { levelFor, xpFromTicks } from '../../lib/gamification'

type XpProps = { totalTicks: number }

/**
 * The full level card for Progress: level, name, and the bar to the next level.
 * XP comes straight from the ticks already loaded, so nothing extra is fetched.
 */
export default function LevelCard({ totalTicks }: XpProps) {
  const xp = xpFromTicks(totalTicks)
  const { level, title, intoLevel, needed, toNext, progress } = levelFor(xp)

  return (
    <Panel title="Level" hint={`${xp} XP`}>
      <div className="flex items-center gap-4">
        <div className="glow grid h-16 w-16 shrink-0 place-items-center rounded-full border-2 border-accent bg-accent/10">
          <span className="glow-text text-24 font-semibold text-accent">{level}</span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-15 font-medium text-ink">{title}</span>
            <span className="text-13 whitespace-nowrap text-muted tabular-nums">
              {intoLevel} / {needed} XP
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-line">
            <div
              className="glow-soft h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>

          <span className="text-13 text-muted">
            {toNext} XP to level {level + 1} · {totalTicks} tick
            {totalTicks === 1 ? '' : 's'} all time
          </span>
        </div>
      </div>
    </Panel>
  )
}

/** The compact version for the Tick page header, so XP moves as you tick. */
export function LevelPill({ totalTicks }: XpProps) {
  const xp = xpFromTicks(totalTicks)
  const { level, title } = levelFor(xp)

  return (
    <span
      title={`${xp} XP · ${totalTicks} ticks all time`}
      className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5 text-13"
    >
      <Sparkles aria-hidden="true" size={14} strokeWidth={1.5} className="text-accent" />
      <span className="font-medium text-ink">Level {level}</span>
      <span className="text-muted">{title}</span>
    </span>
  )
}
