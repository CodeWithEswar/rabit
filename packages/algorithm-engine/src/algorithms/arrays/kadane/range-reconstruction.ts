import type {
  CircularSubarrayResult,
  KadaneWindowRange,
  LinearSubarrayResult,
  SubarrayPolicy,
} from "../../../structures/arrays/kadane-state"
import type { KadaneObjective } from "./objective-transition"

export function makeLinearResult(
  sum: number,
  start: number,
  endExclusive: number,
): LinearSubarrayResult {
  return {
    sum,
    start,
    endExclusive,
    length: endExclusive - start,
  }
}

/**
 * Canonical earliest-range tie comparator:
 * 1. Better sum (higher for max, lower for min)
 * 2. Earlier start index
 * 3. Earlier endExclusive boundary
 */
export function isLinearCandidateBetter(
  objective: KadaneObjective,
  candidate: LinearSubarrayResult,
  incumbent: LinearSubarrayResult,
): boolean {
  if (candidate.sum !== incumbent.sum) {
    return objective === "maximum"
      ? candidate.sum > incumbent.sum
      : candidate.sum < incumbent.sum
  }
  if (candidate.start !== incumbent.start) {
    return candidate.start < incumbent.start
  }
  return candidate.endExclusive < incumbent.endExclusive
}

export function applySubarrayPolicy(
  objective: KadaneObjective,
  policy: SubarrayPolicy,
  nonemptyBest: LinearSubarrayResult | null,
): { result: LinearSubarrayResult | null; policyCompared: boolean } {
  if (policy === "nonempty") {
    return { result: nonemptyBest, policyCompared: false }
  }
  const emptyCandidate = makeLinearResult(0, 0, 0)
  if (!nonemptyBest) {
    return { result: emptyCandidate, policyCompared: false }
  }
  const keepNonempty =
    objective === "maximum" ? nonemptyBest.sum > 0 : nonemptyBest.sum < 0
  return {
    result: keepNonempty ? nonemptyBest : emptyCandidate,
    policyCompared: true,
  }
}

/**
 * Reconstructs ordered circular complement segments from an excluded proper linear range [l, r).
 */
export function reconstructCircularComplement(
  n: number,
  excludedStart: number,
  excludedEndExclusive: number,
): {
  start: number
  length: number
  wraps: boolean
  segments: KadaneWindowRange[]
} {
  const excludedLen = excludedEndExclusive - excludedStart
  const length = n - excludedLen
  const start = excludedEndExclusive % n
  const segments: KadaneWindowRange[] = []
  if (excludedEndExclusive < n) {
    segments.push({ start: excludedEndExclusive, endExclusive: n })
  }
  if (excludedStart > 0) {
    segments.push({ start: 0, endExclusive: excludedStart })
  }
  const wraps = segments.length === 2
  return {
    start,
    length,
    wraps,
    segments,
  }
}

export function buildNonWrappingCircularResult(
  linearMax: LinearSubarrayResult,
  excludedRange: KadaneWindowRange | null,
): CircularSubarrayResult {
  return {
    sum: linearMax.sum,
    start: linearMax.start,
    length: linearMax.length,
    wraps: false,
    segments: [{ start: linearMax.start, endExclusive: linearMax.endExclusive }],
    excludedRange,
  }
}
