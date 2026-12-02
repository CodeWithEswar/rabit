import type { ComplexityDefinition } from "../../../core/contracts"

export const COMB_SORT_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(n log n)",
  averageTime: "Depends on input disorder & shrink factor (empirically sub-quadratic)",
  worstTime: "O(n²)",
  auxiliarySpace: "Θ(1)",
  stable: false,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "shrinking-gap-exchange",
  comparisonModel: "comparison",
  assumptions: [
    "Non-adaptive: even already-sorted arrays must step through all floor(gap / shrinkFactor) reduction sweeps down to gap = 1 in Θ(n log n) time before termination.",
    "Upper bound O(n²): logarithmic gap-reduction passes take O(n log n), while final adjacent gap = 1 convergence passes can reach O(n²) if heavy disorder survives.",
    "Average case varies with shrinkFactor (default 1.3), input distribution, and residual inversions entering gap = 1; no unsupported universal tight average formula is claimed.",
    "Unstable: nonadjacent exchanges at gap > 1 can invert relative ordering of equal keys without ever comparing them directly.",
  ],
  explanation:
    "Comb Sort generalizes Bubble Sort by starting comparison gaps at n and dividing by shrinkFactor (default 1.3) each pass down to gap = 1, terminating only after a gap = 1 pass completes with zero swaps.",
}
