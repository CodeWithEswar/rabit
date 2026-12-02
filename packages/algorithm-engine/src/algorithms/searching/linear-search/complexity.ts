import type { ComplexityDefinition } from "../../../core/contracts"
import type { LinearSearchMode } from "./search-modes"

export const LINEAR_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) (first) · Θ(n) (last / all)",
  averageTime: "(n + 1) / 2 comparisons (uniform successful first search) · Θ(n) otherwise",
  worstTime: "Θ(n)",
  auxiliarySpace: "Θ(1) working (Θ(k) result indices in all-occurrence mode)",
  stable: true,
  inPlace: true,
  adaptive: true,
  recursive: false,
  strategy: "sequential",
  comparisonModel: "comparison",
  assumptions: [
    "Operates on arbitrary sorted or unsorted random-access sequences of length n.",
    "First-occurrence mode terminates immediately upon finding a[i] === target.",
    "Average-case formula E[C] = (n + 1) / 2 assumes target is present once with uniform probability 1 / n across indices 0..n - 1.",
    "Last-occurrence mode intentionally uses canonical forward left-to-right traversal across all n elements.",
  ],
  explanation:
    "Inspects each element sequentially from index 0. First-occurrence stops early at the smallest matching index (1 to n comparisons); last and all-occurrence scan all n elements.",
}

export interface LinearSearchTheoreticalMetrics {
  n: number
  mode: LinearSearchMode
  comparisons: number
  unvisitedElements: number
  expectedSuccessfulFirstComparisons: number
  bestCaseComparisons: number
  worstCaseComparisons: number
}

export function computeLinearSearchComplexityEstimate(params: {
  n: number
  mode: LinearSearchMode
  firstMatchIndex: number | null
}): LinearSearchTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(params.n))
  if (safeN === 0) {
    return {
      n: 0,
      mode: params.mode,
      comparisons: 0,
      unvisitedElements: 0,
      expectedSuccessfulFirstComparisons: 0,
      bestCaseComparisons: 0,
      worstCaseComparisons: 0,
    }
  }

  const comparisons =
    params.mode === "first" &&
    params.firstMatchIndex !== null &&
    params.firstMatchIndex >= 0 &&
    params.firstMatchIndex < safeN
      ? params.firstMatchIndex + 1
      : safeN

  return {
    n: safeN,
    mode: params.mode,
    comparisons,
    unvisitedElements: Math.max(0, safeN - comparisons),
    expectedSuccessfulFirstComparisons: Number(((safeN + 1) / 2).toFixed(2)),
    bestCaseComparisons: params.mode === "first" ? 1 : safeN,
    worstCaseComparisons: safeN,
  }
}
