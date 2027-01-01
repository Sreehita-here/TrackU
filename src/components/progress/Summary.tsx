import { percentOf, type Totals } from '../../lib/stats'
import Panel from './Panel'

type SummaryProps = {
  /** The month being shown, written out, for example "January 2027". */
  monthName: string
  /** Every eligible habit-day in that month, ticked or not. */
  month: Totals
  /** Today on its own. */
  today: Totals
}

function rate(totals: Totals): string {
  const percent = percentOf(totals)
  return percent === null ? '–' : `${percent}%`
}

/** The summary line (section 8.2): month rate, completed over eligible, today. */
export default function Summary({ monthName, month, today }: SummaryProps) {
  const monthPercent = percentOf(month)

  return (
    <Panel title="Summary">
      <dl className="grid grid-cols-3 gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <dt className="truncate text-13 text-muted">{monthName}</dt>
          <dd className="text-18 font-semibold text-ink wide:text-24">{rate(month)}</dd>
          <div className="h-1 w-full overflow-hidden rounded-full bg-line">
            <div className="glow-soft h-full rounded-full bg-accent" style={{ width: `${monthPercent ?? 0}%` }} />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <dt className="text-13 text-muted">Completed</dt>
          <dd className="text-18 font-semibold text-ink wide:text-24">
            {month.done}
            <span className="text-13 font-normal text-muted"> / {month.eligible}</span>
          </dd>
          <span className="text-13 text-muted">habit-days done</span>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <dt className="text-13 text-muted">Today</dt>
          <dd className="text-18 font-semibold text-ink wide:text-24">{rate(today)}</dd>
          <span className="text-13 text-muted">
            {today.eligible === 0 ? 'nothing due' : `${today.done} of ${today.eligible} done`}
          </span>
        </div>
      </dl>
    </Panel>
  )
}
