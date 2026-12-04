import type { ComplexityDefinition } from "../../../core/contracts"

export const PREFIX_SUM_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) per preprocessed query · Θ(n) construction",
  averageTime: "Θ(n) build · Θ(1) query · Expected Θ(n) subarray K",
  worstTime: "Θ(n + q) range queries · Θ(n²) quadratic subarrays · Θ(rc) 2D build",
  auxiliarySpace: "Θ(n) 1D prefix/map · Θ((r+1)(c+1)) 2D matrix",
  stable: true,
  inPlace: false,
  adaptive: false,
  recursive: false,
  strategy: "cumulative-prefix-range-query",
  comparisonModel: "non-comparison",
  assumptions: [
    "Preprocessing 1D input A[0..n-1] takes Θ(n) time and Θ(n) extra space (length n inclusive or n+1 exclusive).",
    "After preprocessing, any validated 1D range sum or range average runs in Θ(1) time and Θ(1) workspace.",
    "A single range query including build cost is Θ(n), not O(1); prefix sums amortize across q >= 2 overlapping or large queries cleanly (Θ(n + q) vs worst Θ(nq) direct).",
    "Subarray Sum Equals K with a frequency map runs in expected Θ(n) time assuming expected O(1) hash-map lookup/insert.",
    "2D matrix prefix construction takes Θ((r+1)(c+1)) space and Θ(rc) arithmetic time for positive dimensions, answering rectangle sums in Θ(1).",
  ],
  explanation:
    "Prefix Sum trades Θ(n) preprocessing space and time for constant-time Θ(1) static interval queries via common-prefix cancellation P[R+1] - P[L], while extending cleanly to occurrence counting, O(n)-expected hash-map subarray matching, and 2D inclusion-exclusion rectangle queries.",
}
