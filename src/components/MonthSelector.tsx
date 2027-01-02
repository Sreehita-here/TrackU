import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { currentMonthKey, formatMonth, shiftMonth } from '../lib/dates'

type MonthSelectorProps = {
  month: string
  onChange: (month: string) => void
}

const ARROW_CLASS =
  'grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-canvas hover:text-accent disabled:opacity-30 disabled:hover:bg-transparent'

/**
 * Refined pill-styled month selector shared by Tick and Progress.
 */
export default function MonthSelector({ month, onChange }: MonthSelectorProps) {
  const now = currentMonthKey()
  const next = shiftMonth(month, 1)

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5 rounded-xl border border-line bg-surface p-0.5 elev-xs">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          aria-label="Previous month"
          onClick={() => onChange(shiftMonth(month, -1))}
          className={ARROW_CLASS}
        >
          <ChevronLeft aria-hidden="true" size={16} strokeWidth={2} />
        </motion.button>
        <span className="min-w-[8.75rem] px-2 text-center font-mono text-13 font-medium text-ink">
          {formatMonth(month)}
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          aria-label="Next month"
          disabled={next > now}
          onClick={() => onChange(next)}
          className={ARROW_CLASS}
        >
          <ChevronRight aria-hidden="true" size={16} strokeWidth={2} />
        </motion.button>
      </div>
      <button
        type="button"
        onClick={() => onChange(now)}
        disabled={month === now}
        className="rounded-xl border border-line bg-surface px-3 py-2 text-12 font-semibold text-muted transition-all duration-150 hover:border-accent/40 hover:text-accent disabled:opacity-40 elev-xs"
      >
        Today
      </button>
    </div>
  )
}
