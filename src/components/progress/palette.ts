/**
 * Refined Editorial Atelier chart palette matching our CSS custom properties.
 */
export const WEEK_TINT = {
  light: ['#6e86b8', '#b86e87', '#579c97', '#be9b57', '#7a9c6e'],
  dark: ['#7aa2ff', '#ff8fb3', '#45dcd1', '#f4c66a', '#9be07a'],
} as const

export type ChartTheme = keyof typeof WEEK_TINT

export function tintFor(index: number, theme: ChartTheme): string {
  const tints = WEEK_TINT[theme]
  return tints[index % tints.length]
}

export const AXIS = { light: '#5e5a52', dark: '#9f9ca6' }
export const GRID = { light: '#e2ddd3', dark: '#25252e' }
