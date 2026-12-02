import { COMB_SORT_INPUT_LIMITS } from "./schema"

export const COMB_SHRINK_PRESETS: readonly {
  id: string
  factor: number
  label: string
  note: string
}[] = [
  {
    id: "shrink-1.1",
    factor: 1.1,
    label: "1.1",
    note: "Gradual shrink reducing gap slowly across extra passes.",
  },
  {
    id: "shrink-1.2",
    factor: 1.2,
    label: "1.2",
    note: "Conservative shrink factor between gradual and standard.",
  },
  {
    id: "shrink-1.3",
    factor: 1.3,
    label: "1.3 — Default",
    note: "Conventional empirical default shrink factor.",
  },
  {
    id: "shrink-1.5",
    factor: 1.5,
    label: "1.5",
    note: "Faster gap reduction leaving more disorder for final gap-1 passes.",
  },
  {
    id: "shrink-2.0",
    factor: 2.0,
    label: "2.0",
    note: "Aggressive halving shrink often causing multiple gap-1 convergence passes.",
  },
]

export function parseShrinkFactorVariant(variant?: string | null): number | undefined {
  if (!variant) return undefined
  const match = /^shrink-([0-9]+(?:\.[0-9]+)?)$/.exec(variant.trim())
  if (!match) return undefined
  const num = Number(match[1])
  if (
    Number.isFinite(num) &&
    num >= COMB_SORT_INPUT_LIMITS.minShrinkFactor &&
    num <= COMB_SORT_INPUT_LIMITS.maxShrinkFactor
  ) {
    return num
  }
  return undefined
}

export function validateShrinkFactor(
  shrinkFactor: number,
): { ok: true; factor: number } | { ok: false; error: string } {
  if (!Number.isFinite(shrinkFactor) || Number.isNaN(shrinkFactor)) {
    return { ok: false, error: "Shrink factor must be a finite number." }
  }
  if (
    shrinkFactor < COMB_SORT_INPUT_LIMITS.minShrinkFactor ||
    shrinkFactor > COMB_SORT_INPUT_LIMITS.maxShrinkFactor
  ) {
    return {
      ok: false,
      error: `Shrink factor must stay within [${COMB_SORT_INPUT_LIMITS.minShrinkFactor}, ${COMB_SORT_INPUT_LIMITS.maxShrinkFactor}].`,
    }
  }
  return { ok: true, factor: shrinkFactor }
}

export function calculateNextCombGap(gap: number, shrinkFactor: number): {
  rawQuotient: number
  flooredValue: number
  nextGap: number
} {
  const rawQuotient = gap / shrinkFactor
  const flooredValue = Math.floor(rawQuotient)
  const nextGap = Math.max(1, flooredValue)
  return { rawQuotient, flooredValue, nextGap }
}

/**
 * Planned distinct gap reduction sequence down to gap = 1 for array length n.
 * Does not predict repeated gap = 1 convergence passes needed on unsorted input.
 */
export function computePlannedCombGaps(
  n: number,
  shrinkFactor: number = COMB_SORT_INPUT_LIMITS.defaultShrinkFactor,
): number[] {
  const valid = validateShrinkFactor(shrinkFactor)
  if (!valid.ok) {
    throw new Error(valid.error)
  }
  if (n < 2) return []
  const gaps: number[] = []
  let gap = n
  while (gap > 1) {
    gap = Math.max(1, Math.floor(gap / valid.factor))
    gaps.push(gap)
  }
  return gaps
}

/**
 * Exact comparison count on an already-sorted array of length n for fixed shrinkFactor:
 * sum of (n - g) across all planned gap reductions ending at gap = 1.
 */
export function computeCombSortedComparisons(
  n: number,
  shrinkFactor: number = COMB_SORT_INPUT_LIMITS.defaultShrinkFactor,
): number {
  const gaps = computePlannedCombGaps(n, shrinkFactor)
  return gaps.reduce((sum, gap) => sum + Math.max(0, n - gap), 0)
}
