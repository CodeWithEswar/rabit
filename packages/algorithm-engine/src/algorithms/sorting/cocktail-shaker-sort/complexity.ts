import type { ComplexityDefinition } from "../../../core/contracts"

export interface CocktailTheoreticalMetrics {
  n: number
  bestComparisons: number
  worstComparisons: number
  worstSwaps: number
  worstWrites: number
  maxPossibleSweeps: number
}

export function computeTheoreticalCocktailMetrics(
  n: number,
): CocktailTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  if (safeN === 0) {
    return {
      n: 0,
      bestComparisons: 0,
      worstComparisons: 0,
      worstSwaps: 0,
      worstWrites: 0,
      maxPossibleSweeps: 0,
    }
  }
  const worst = (safeN * (safeN - 1)) / 2
  return {
    n: safeN,
    bestComparisons: Math.max(0, safeN - 1),
    worstComparisons: worst,
    worstSwaps: worst,
    worstWrites: 2 * worst,
    maxPossibleSweeps: safeN - 1,
  }
}

export const COCKTAIL_SORT_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(n)",
  averageTime: "Θ(n²)",
  worstTime: "Θ(n²)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: true,
  online: false,
  recursive: false,
  strategy: "bidirectional-adjacent-exchange",
  comparisonModel: "comparison",
  assumptions: [
    "Ascending strict `>` comparisons on adjacent indices in both forward and backward sweeps preserve duplicate identity order.",
    "In-place kernel uses only scalar boundary indices (`left`, `right`, `i`), swap flag `swapped`, and a temporary swap reference — O(1) kernel auxiliary space (distinct from immutable input copies and execution trace history).",
    "Adaptive early exit ends execution in Θ(n) (max(0, n - 1) comparisons, 0 swaps) on already-sorted arrays.",
    "Bidirectional traversal eliminates the unidirectional turtle bottleneck (e.g. smallest-last arrays) without changing Θ(n²) asymptotic average or worst-case growth.",
  ],
  explanation:
    "Cocktail Shaker Sort alternates left-to-right forward sweeps and right-to-left backward sweeps while contracting both active range endpoints [left, right].",
}
