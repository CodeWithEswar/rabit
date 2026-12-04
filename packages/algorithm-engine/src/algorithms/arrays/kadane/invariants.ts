import type { KadaneDecision } from "../../../structures/arrays/kadane-state"

export interface KadaneInvariantCheck {
  label: string
  holds: boolean
  detail: string
}

export function verifyPrefixSubarrayInvariant(params: {
  values: readonly number[]
  processedEnd: number
  currentRange: { start: number; endExclusive: number } | null
  currentSum: number | null
  bestRange: { start: number; endExclusive: number } | null
  bestSum: number | null
}): KadaneInvariantCheck {
  const { values, processedEnd, currentRange, currentSum, bestRange, bestSum } = params
  if (processedEnd <= 0 || !currentRange || currentSum === null || !bestRange || bestSum === null) {
    return {
      label: "Initialization boundary",
      holds: true,
      detail: "Empty prefix processed; no array slot read before verification.",
    }
  }
  const curSliceSum = values
    .slice(currentRange.start, currentRange.endExclusive)
    .reduce((acc, v) => acc + v, 0)
  const bestSliceSum = values
    .slice(bestRange.start, bestRange.endExclusive)
    .reduce((acc, v) => acc + v, 0)
  const validBounds =
    currentRange.endExclusive === processedEnd &&
    currentRange.start >= 0 &&
    currentRange.start < currentRange.endExclusive &&
    bestRange.start >= 0 &&
    bestRange.endExclusive <= processedEnd &&
    curSliceSum === currentSum &&
    bestSliceSum === bestSum
  return {
    label: validBounds ? "Prefix optimality holds" : "Invariant mismatch",
    holds: validBounds,
    detail: `cur [${currentRange.start}, ${currentRange.endExclusive}) = ${currentSum}; best [${bestRange.start}, ${bestRange.endExclusive}) = ${bestSum} over [0, ${processedEnd}).`,
  }
}

export function formatDecisionHeadline(
  decision: KadaneDecision,
  objective: "maximum" | "minimum",
  value: number,
): string {
  if (decision === "initialize") return `Initialize at A[0] = ${value}`
  if (decision === "restart") {
    return objective === "maximum"
      ? `Restart at A[i] = ${value}`
      : `Restart at A[i] = ${value} (lower)`
  }
  return objective === "maximum" ? "Extend existing subarray" : "Extend existing subarray"
}
