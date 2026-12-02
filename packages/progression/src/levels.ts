import { PROGRESSION_CURVE_VERSION, PROGRESSION_MAX_LEVEL } from "./contracts"

export interface LevelProgressBreakdown {
  curveVersion: number
  level: number
  totalXp: number
  xpIntoLevel: number
  xpRequiredForCurrentLevel: number
  xpToNextLevel: number
  currentLevelStartXp: number
  nextLevelThresholdXp: number
  progressRatio: number
}

/**
 * Authoritative deterministic Level Curve (v1):
 * XP required to advance from level L to L + 1 = 100 + 25 * (L - 1) + 5 * (L - 1)^2
 * Examples:
 * - L1 -> L2: 100 XP
 * - L2 -> L3: 130 XP
 * - L3 -> L4: 170 XP
 * - L4 -> L5: 220 XP
 * - L5 -> L6: 280 XP
 */
export function xpRequiredForLevel(level: number): number {
  const safeL = Math.max(1, Math.min(Math.floor(level), PROGRESSION_MAX_LEVEL))
  const offset = safeL - 1
  return 100 + 25 * offset + 5 * offset * offset
}

/** Cumulative total XP needed to reach `targetLevel` starting from Level 1 (0 XP). */
export function totalXpForLevel(targetLevel: number): number {
  const safeTarget = Math.max(
    1,
    Math.min(Math.floor(targetLevel), PROGRESSION_MAX_LEVEL),
  )
  let total = 0
  for (let l = 1; l < safeTarget; l += 1) {
    total += xpRequiredForLevel(l)
  }
  return total
}

/** Derive exact level and within-level progression cleanly from total XP. */
export function computeLevelFromXp(rawXp: number): LevelProgressBreakdown {
  const totalXp = Math.max(0, Math.floor(Number.isFinite(rawXp) ? rawXp : 0))
  let level = 1
  let accumulated = 0

  while (level < PROGRESSION_MAX_LEVEL) {
    const cost = xpRequiredForLevel(level)
    if (accumulated + cost > totalXp) {
      break
    }
    accumulated += cost
    level += 1
  }

  const required = xpRequiredForLevel(level)
  const xpIntoLevel = Math.max(0, totalXp - accumulated)
  const xpToNextLevel =
    level >= PROGRESSION_MAX_LEVEL ? 0 : Math.max(0, required - xpIntoLevel)
  const progressRatio =
    level >= PROGRESSION_MAX_LEVEL
      ? 1
      : Math.min(1, xpIntoLevel / Math.max(1, required))

  return {
    curveVersion: PROGRESSION_CURVE_VERSION,
    level,
    totalXp,
    xpIntoLevel,
    xpRequiredForCurrentLevel: required,
    xpToNextLevel,
    currentLevelStartXp: accumulated,
    nextLevelThresholdXp: accumulated + required,
    progressRatio,
  }
}

/** Precompute progression curve data points up to `maxLevel` for interactive charts/calculators. */
export function buildLevelCurveSeries(maxLevel = 50): Array<{
  level: number
  stepXp: number
  cumulativeXp: number
}> {
  const bound = Math.max(1, Math.min(Math.floor(maxLevel), 200))
  const rows: Array<{ level: number; stepXp: number; cumulativeXp: number }> = []
  let cumulativeXp = 0
  for (let l = 1; l <= bound; l += 1) {
    const stepXp = xpRequiredForLevel(l)
    rows.push({ level: l, stepXp, cumulativeXp })
    cumulativeXp += stepXp
  }
  return rows
}
