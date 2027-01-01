/**
 * The chart colours. The five week tints match the ones the month grid uses
 * (section 6). They are listed per theme because the dark theme lights them up
 * so the charts read as neon against the dark canvas.
 */
export const WEEK_TINT = {
  light: ['#7f92bb', '#b0798d', '#6f9e9e', '#bda169', '#8fa079'],
  dark: ['#7aa2ff', '#ff8fb3', '#3fe0d6', '#ffcb6b', '#9be870'],
} as const

export type ChartTheme = keyof typeof WEEK_TINT

/** The tint for a week block: days 1-7 get the first, 8-14 the second, and so on. */
export function tintFor(index: number, theme: ChartTheme): string {
  const tints = WEEK_TINT[theme]
  return tints[index % tints.length]
}

/** Recharts needs plain colours, so the theme's greys are listed here too. */
export const AXIS = { light: '#55524a', dark: '#a09e9a' }
export const GRID = { light: '#d9d4c8', dark: '#2c2c34' }
