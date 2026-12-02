export interface CandidateIntervalResult {
  stoppingBound: number
  low: number
  high: number
  size: number
  outOfBounds: boolean
}

/**
 * Computes candidate bounds from the exponential stopping bound without reading out of bounds.
 * Because `Math.floor(bound / 2)` was already proven < target (or index 0 when bound === 1),
 * `low = Math.floor(bound / 2) + 1` excludes previously inspected positions cleanly.
 */
export function computeExponentialCandidateInterval(
  stoppingBound: number,
  elementCount: number,
): CandidateIntervalResult {
  const low = Math.floor(stoppingBound / 2) + 1
  const high = Math.min(stoppingBound, elementCount - 1)
  const size = Math.max(0, high - low + 1)
  return {
    stoppingBound,
    low,
    high,
    size,
    outOfBounds: stoppingBound >= elementCount,
  }
}

export function safeNextDoubledBound(bound: number): number {
  const next = bound * 2
  if (!Number.isSafeInteger(next) || next <= bound) {
    throw new RangeError(
      `Exponential bound overflowed safe integer limits at ${bound}.`,
    )
  }
  return next
}
