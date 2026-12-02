import type { ComplexityDefinition } from "../../../core/contracts"
import type { BinarySearchImplementation, BinarySearchMode } from "./search-modes"

export const BINARY_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) (standard midpoint hit) · Θ(log n) (boundary / bound modes)",
  averageTime: "Θ(log n)",
  worstTime: "Θ(log n) (O(log n + k) to materialize k matches in all mode)",
  auxiliarySpace: "Θ(1) iterative · Θ(log n) recursive stack · Θ(k) output in all mode",
  stable: true,
  inPlace: true,
  adaptive: false,
  recursive: true,
  strategy: "divide-and-conquer",
  comparisonModel: "comparison",
  assumptions: [
    "Requires non-decreasing sorted random-access array input.",
    "Standard mode checks equality then ordering: max floor(log2(n)) + 1 midpoint probes for n > 0.",
    "Input sortedness verification and optional sorting run separately prior to Binary Search timing.",
    "Boundary (first/last) and bound (lower/upper) searches preserve candidates and always shrink until convergence.",
  ],
  explanation:
    "Halves active sorted intervals each iteration via overflow-safe low + floor((high - low) / 2), eliminating at least half of remaining elements per probe for O(log n) worst-case lookup.",
}

export function computeBinarySearchMaxProbes(n: number): number {
  const safeN = Math.max(0, Math.floor(n))
  if (safeN === 0) return 0
  return Math.floor(Math.log2(safeN)) + 1
}

export interface BinarySearchTheoreticalMetrics {
  n: number
  mode: BinarySearchMode
  implementation: BinarySearchImplementation
  maxProbes: number
  linearWorstProbes: number
  probeReductionPercent: number
  speedupFactor: number
  auxiliarySpace: string
}

export function computeBinarySearchTheoreticalMetrics(
  n: number,
  mode: BinarySearchMode = "standard",
  implementation: BinarySearchImplementation = "iterative",
): BinarySearchTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  const singleProbes = computeBinarySearchMaxProbes(safeN)
  const maxProbes = mode === "all" ? singleProbes * 2 : singleProbes
  const linearWorstProbes = safeN
  const probeReductionPercent =
    safeN > 0 ? ((safeN - singleProbes) / safeN) * 100 : 0
  const speedupFactor = singleProbes > 0 ? safeN / singleProbes : 1
  const auxiliarySpace =
    implementation === "recursive"
      ? "Θ(log n) call stack"
      : mode === "all"
        ? "Θ(1) working + Θ(k) output"
        : "Θ(1)"
  return {
    n: safeN,
    mode,
    implementation,
    maxProbes,
    linearWorstProbes,
    probeReductionPercent,
    speedupFactor,
    auxiliarySpace,
  }
}
