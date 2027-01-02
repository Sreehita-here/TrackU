type BrandMarkProps = {
  size?: number
  className?: string
}

/**
 * Custom minimal geometric TrackU mark: a refined 2×2 check-grid representing
 * consistent daily ticks building momentum over time.
 */
export default function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="9" fill="var(--c-accent)" />
      <rect x="7" y="7" width="7.5" height="7.5" rx="2.2" fill="var(--c-accent-contrast)" fillOpacity="0.95" />
      <rect x="17.5" y="7" width="7.5" height="7.5" rx="2.2" fill="var(--c-accent-contrast)" fillOpacity="0.38" />
      <rect x="7" y="17.5" width="7.5" height="7.5" rx="2.2" fill="var(--c-accent-contrast)" fillOpacity="0.55" />
      <path
        d="M19 21.5L21 23.5L24.5 19"
        stroke="var(--c-accent-contrast)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
