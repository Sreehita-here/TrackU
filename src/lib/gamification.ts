/**
 * The little bit of game: every ticked period earns XP, XP buys levels.
 * All of it is derived from ticks you already have, so nothing is stored.
 */

/** XP for one ticked period (a day, week, month or custom period). */
export const XP_PER_TICK = 10

/** Level names, used from the front and repeated for very high levels. */
const TITLES = [
  'Novice',
  'Starter',
  'Builder',
  'Steady',
  'Consistent',
  'Focused',
  'Disciplined',
  'Relentless',
  'Unstoppable',
  'Legend',
] as const

export type Level = {
  /** Starts at 1 and never drops. */
  level: number
  /** A word for the level, for example "Consistent". */
  title: string
  /** Total XP earned so far. */
  xp: number
  /** XP earned inside the current level. */
  intoLevel: number
  /** XP this whole level costs. */
  needed: number
  /** XP still missing before the next level. */
  toNext: number
  /** 0 to 1, how full the bar is. */
  progress: number
}

/** Total ticks turned into XP. */
export function xpFromTicks(totalTicks: number): number {
  return Math.max(0, Math.floor(totalTicks)) * XP_PER_TICK
}

/**
 * Where a total XP lands. Level 1 costs 100 XP, and each level after it costs
 * 50 more than the one before, so early levels come quickly and later ones
 * take a while.
 */
export function levelFor(xp: number): Level {
  const safe = Math.max(0, Math.floor(xp))
  let level = 1
  let intoLevel = safe
  let needed = 100

  while (intoLevel >= needed) {
    intoLevel -= needed
    level += 1
    needed = 100 + 50 * (level - 1)
  }

  return {
    level,
    title: TITLES[Math.min(level, TITLES.length) - 1],
    xp: safe,
    intoLevel,
    needed,
    toNext: needed - intoLevel,
    progress: needed === 0 ? 0 : intoLevel / needed,
  }
}
