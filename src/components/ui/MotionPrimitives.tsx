import {
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion'

/** Shared spring physics matching the Editorial Atelier tactile feel. */
export const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.7 }
export const SPRING_SOFT = { type: 'spring' as const, stiffness: 280, damping: 28, mass: 0.9 }
export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const

/** Smooth route-level entrance transition. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
      className="flex flex-1 flex-col"
    >
      {children}
    </motion.div>
  )
}

/** Staggered entrance block for cards, bento tiles, and list items. */
export function RevealItem({
  children,
  index = 0,
  className = '',
}: {
  children: ReactNode
  index?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.38,
        delay: Math.min(index * 0.045, 0.32),
        ease: EASE_OUT_EXPO,
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/**
 * Magnetic cursor-attracted button for primary CTAs. Subtle, physical, and
 * respects reduced motion automatically through MotionConfig.
 */
type MagneticButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  strength?: number
  children: ReactNode
}

export function MagneticButton({
  strength = 0.22,
  className = '',
  children,
  onMouseMove,
  onMouseLeave,
  disabled,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 320, damping: 22 })
  const sy = useSpring(y, { stiffness: 320, damping: 22 })

  function handleMove(event: MouseEvent<HTMLButtonElement>) {
    onMouseMove?.(event)
    if (disabled || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    x.set(dx * strength)
    y.set(dy * strength)
  }

  function handleLeave(event: MouseEvent<HTMLButtonElement>) {
    onMouseLeave?.(event)
    x.set(0)
    y.set(0)
  }

  return (
    <motion.button
      ref={ref}
      style={{ x: sx, y: sy }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      disabled={disabled}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  )
}

/**
 * Subtle pointer-driven 3D tilt + liquid cursor spotlight card.
 * Used selectively for hero panels, KPI bento cards, and the Login preview.
 */
export function TiltCard({
  children,
  className = '',
  intensity = 4,
  spotlight = true,
}: {
  children: ReactNode
  className?: string
  intensity?: number
  spotlight?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const smx = useSpring(mx, { stiffness: 260, damping: 28 })
  const smy = useSpring(my, { stiffness: 260, damping: 28 })

  const rotateY = useTransform(smx, [0, 1], [-intensity, intensity])
  const rotateX = useTransform(smy, [0, 1], [intensity, -intensity])
  const px = useMotionValue(50)
  const py = useMotionValue(50)
  const background = useMotionTemplate`radial-gradient(320px circle at ${px}% ${py}%, color-mix(in srgb, var(--c-accent) 11%, transparent), transparent 65%)`

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const nx = (event.clientX - rect.left) / rect.width
    const ny = (event.clientY - rect.top) / rect.height
    mx.set(nx)
    my.set(ny)
    px.set(nx * 100)
    py.set(ny * 100)
  }

  function handleLeave() {
    mx.set(0.5)
    my.set(0.5)
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transformPerspective: 900,
        rotateX,
        rotateY,
      }}
      className={`group relative ${className}`}
    >
      {spotlight && (
        <motion.div
          aria-hidden="true"
          style={{ background }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      )}
      {children}
    </motion.div>
  )
}

/**
 * Hold-to-confirm button for deliberate destructive actions (e.g. archive/delete).
 * Fills smoothly while pressed; triggers `onConfirm` once held for `durationMs`.
 */
export function HoldToConfirmButton({
  label,
  holdingLabel = 'Keep holding…',
  durationMs = 850,
  disabled = false,
  onConfirm,
  className = '',
}: {
  label: string
  holdingLabel?: string
  durationMs?: number
  disabled?: boolean
  onConfirm: () => void
  className?: string
}) {
  const [holding, setHolding] = useState(false)
  const timerRef = useRef<number | null>(null)

  function cancel() {
    setHolding(false)
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function start() {
    if (disabled) return
    setHolding(true)
    timerRef.current = window.setTimeout(() => {
      setHolding(false)
      timerRef.current = null
      onConfirm()
    }, durationMs)
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start()
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') cancel()
      }}
      className={`relative overflow-hidden rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-transform active:scale-[0.98] disabled:opacity-50 ${className}`}
    >
      <motion.span
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: holding ? 1 : 0 }}
        transition={{ duration: holding ? durationMs / 1000 : 0.16, ease: 'linear' }}
        style={{ transformOrigin: 'left center' }}
        className="pointer-events-none absolute inset-0 bg-black/25"
      />
      <span className="relative">{holding ? holdingLabel : label}</span>
    </button>
  )
}
