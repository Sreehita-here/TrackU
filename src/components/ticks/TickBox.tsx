import { motion } from 'framer-motion'
import { Minus } from 'lucide-react'
import type { CellState } from '../../lib/ticks'
import { SPRING_SNAPPY } from '../ui/MotionPrimitives'

type TickBoxProps = {
  state: CellState
  label: string
  size: 'day' | 'grid'
  disabled?: boolean
  onClick: () => void
  row?: number
  col?: number
}

const SIZE_CLASS = {
  day: 'h-11 w-11 rounded-xl',
  grid: 'h-7 w-7 rounded-lg',
}

/**
 * Tactile checkbox with squash-and-spring feedback and animated check stroke.
 * Preserves full arrow-key grid navigation and ARIA semantics.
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
      ? 'glow border-accent bg-accent text-accent-contrast'
      : state === 'future'
        ? 'border-line/70 bg-surface-subtle text-subtle opacity-45'
        : state === 'blocked'
          ? 'border-transparent bg-transparent text-subtle/60'
          : 'border-line-strong bg-surface text-transparent hover:border-accent hover:bg-accent/10'

  return (
    <motion.button
      type="button"
      whileTap={clickable ? { scale: 0.84 } : undefined}
      animate={state === 'done' ? { scale: [1, 1.14, 1] } : { scale: 1 }}
      transition={SPRING_SNAPPY}
      aria-label={label}
      aria-pressed={state === 'done'}
      aria-disabled={clickable ? undefined : true}
      tabIndex={clickable ? 0 : -1}
      onClick={() => {
        if (clickable) onClick()
      }}
      data-cell={row !== undefined && col !== undefined ? `${row}-${col}` : undefined}
      className={[
        'inline-flex items-center justify-center border transition-colors duration-150',
        SIZE_CLASS[size],
        look,
        clickable ? 'cursor-pointer' : 'cursor-default',
      ].join(' ')}
    >
      {state === 'done' && (
        <svg
          aria-hidden="true"
          width={size === 'day' ? 20 : 14}
          height={size === 'day' ? 20 : 14}
          viewBox="0 0 24 24"
          fill="none"
        >
          <motion.path
            d="M5 12.5L10 17.5L19 7"
            stroke="currentColor"
            strokeWidth={size === 'day' ? 3 : 3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      )}
      {state === 'blocked' && (
        <Minus aria-hidden="true" size={size === 'day' ? 16 : 12} strokeWidth={1.6} />
      )}
    </motion.button>
  )
}
