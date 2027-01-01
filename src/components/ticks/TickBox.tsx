import { Check, Minus } from 'lucide-react'
import type { CellState } from '../../lib/ticks'

type TickBoxProps = {
  state: CellState
  /** The accessible name, for example "Exercise, 3 January, done". */
  label: string
  size: 'day' | 'grid'
  /** True when tapping is not allowed right now (also used while offline). */
  disabled?: boolean
  onClick: () => void
  /** Position in the month grid, used for arrow-key movement. */
  row?: number
  col?: number
}

const SIZE_CLASS = {
  day: 'h-11 w-11',
  grid: 'h-7 w-7',
}

/**
 * One checkbox. Done is an accent fill with a check, Not done is an empty
 * border, Future is faint, and Blocked (before the start date or on/after the
 * archive date) is a dash. Only Done and Not done can be changed (section 7.3).
 *
 * A blocked or future box is still focusable so the arrow keys can move across
 * it, but it reports itself as disabled and ignores clicks and Space.
 */
export default function TickBox({
  state,
  label,
  size,
  disabled = false,
  onClick,
  row,
  col,
}: TickBoxProps) {
  const clickable = (state === 'done' || state === 'todo') && !disabled

  const look =
    state === 'done'
      ? 'glow border-accent bg-accent text-canvas'
      : state === 'future'
        ? 'border-line bg-surface text-muted opacity-40'
        : state === 'blocked'
          ? 'border-transparent bg-transparent text-muted'
          : 'border-line bg-surface text-transparent'

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={state === 'done'}
      aria-disabled={clickable ? undefined : true}
      tabIndex={clickable ? 0 : -1}
      onClick={() => {
        if (clickable) onClick()
      }}
      data-cell={row !== undefined && col !== undefined ? `${row}-${col}` : undefined}
      className={[
        'inline-flex items-center justify-center rounded-md border transition-colors duration-150',
        SIZE_CLASS[size],
        look,
        clickable ? 'cursor-pointer hover:border-accent hover:bg-accent/10' : 'cursor-default',
      ].join(' ')}
    >
      {state === 'done' && (
        <Check aria-hidden="true" size={size === 'day' ? 20 : 14} strokeWidth={2} />
      )}
      {state === 'blocked' && (
        <Minus aria-hidden="true" size={size === 'day' ? 18 : 12} strokeWidth={1.5} />
      )}
    </button>
  )
}
