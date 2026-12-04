import type { ComplexityDefinition } from "../../../core/contracts"

export interface DNFComplexityRow {
  approach: string
  timeComplexity: string
  auxiliarySpace: string
  stable: string
  notes: string
}

export const DNF_COMPLEXITY_TABLE: readonly DNFComplexityRow[] = [
  {
    approach: "Dutch National Flag (In-Place)",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    stable: "No",
    notes: "Exactly n iterations, 2n - L value comparisons, 0 <= S <= L + G physical swaps.",
  },
  {
    approach: "Counting-Based Overwrite (0/1/2)",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1) (3 counts)",
    stable: "Identity lost",
    notes: "Reads n values into [c0, c1, c2] and overwrites n positions; loses original identities.",
  },
  {
    approach: "Stable Three-Bucket Partition",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(n)",
    stable: "Yes",
    notes: "Collects references into less/equal/greater buckets preserving tie order.",
  },
  {
    approach: "Three-Way Quick Sort (Balanced)",
    timeComplexity: "Θ(n log n)",
    auxiliarySpace: "Θ(log n) stack",
    stable: "No",
    notes: "Skips equal-pivot middle region; optimal on balanced or duplicate-rich keys.",
  },
  {
    approach: "Three-Way Quick Sort (All Equal)",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1) frames",
    stable: "No guarantee",
    notes: "Single DNF partition yields empty left [lo, low) and right [mid, hi) ranges.",
  },
  {
    approach: "Three-Way Quick Sort (Worst Case)",
    timeComplexity: "Θ(n²)",
    auxiliarySpace: "Θ(n) stack",
    stable: "No",
    notes: "Skewed deterministic pivots on distinct keys still degrade quadratically.",
  },
]

export function computeDNFTheoreticalMetrics(L: number, E: number, G: number) {
  const n = L + E + G
  return {
    n,
    iterations: n,
    valueComparisons: 2 * n - L,
    pointerUpdates: 2 * L + E + G, // = n + L
    maxPossibleSwapsBound: L + G,
    loopChecks: n + 1,
  }
}

export const dnfComplexity: ComplexityDefinition = {
  bestTime: "Θ(n)",
  averageTime: "Θ(n)",
  worstTime: "Θ(n)",
  auxiliarySpace: "Θ(1) scalar pointers (low, mid, high, temp)",
  stable: false,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "Three-Way In-Place Partitioning & Loop Invariants",
  comparisonModel: "comparison",
  assumptions: [
    "Maintains four regions: [0, low) < pivot, [low, mid) == pivot, [mid, high + 1) unknown, [high + 1, n) > pivot.",
    "Potential function U = high - mid + 1 shrinks by exactly 1 on every branch -> always exactly n classification iterations.",
    "Skips physical self-swaps (low === mid or mid === high); non-adjacent swaps make in-place DNF unstable.",
  ],
  explanation:
    "Dijkstra's Dutch National Flag algorithm classifies an array around a pivot in a single Θ(n) pass with Θ(1) workspace, forming the core of Three-Way Quick Sort.",
}
