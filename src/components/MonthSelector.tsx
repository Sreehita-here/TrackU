import { ChevronLeft, ChevronRight } from 'lucide-react'
import { currentMonthKey, formatMonth, shiftMonth } from '../lib/dates'

type MonthSelectorProps = {
  /** The month being shown, as YYYY-MM. */
  month: string
  onChange: (month: string) => void
}

const ARROW_CLASS =
  'p-2 text-muted transition-colors duration-150 hover:text-accent disabled:opacity-30'

/**
 * Previous, month and year, next, and "Today". Shared by Tick and Progress
 * (section 5). Future months are disabled.
 */
export default function MonthSelector({ month, onChange }: MonthSelectorProps) {
  const now = currentMonthKey()
  const next = shiftMonth(month, 1)

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center rounded-md border border-line bg-surface">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => onChange(shiftMonth(month, -1))}
          className={`${ARROW_CLASS} rounded-l-md`}
        >
          <ChevronLeft aria-hidden="true" size={18} strokeWidth={1.5} />
        </button>
        <span className="min-w-[8.5rem] border-x border-line px-2 py-1 text-center text-15 font-medium text-ink">
          {formatMonth(month)}
        </span>
        <button
          type="button"
          aria-label="Next month"
          disabled={next > now}
          onClick={() => onChange(next)}
          className={`${ARROW_CLASS} rounded-r-md`}
        >
          <ChevronRight aria-hidden="true" size={18} strokeWidth={1.5} />
        </button>
      </div>
      <button
        type="button"
        onClick={() => onChange(now)}
        disabled={month === now}
        className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-13 text-muted transition-colors duration-150 hover:border-accent hover:text-ink disabled:opacity-40"
      >
        Today
      </button>
    </div>
  )
}
