export interface KadaneComplexityRecord {
  key: string
  label: string
  timeComplexity: string
  auxiliarySpace: string
  outputStorage: string
  traceStorage: string
  notes: string
}

export const KADANE_COMPLEXITY_RECORDS: readonly KadaneComplexityRecord[] = [
  {
    key: "space-optimized",
    label: "Space-Optimized Kadane (Maximum / Minimum)",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputStorage: "Θ(1) index pair (or Θ(L) materialized slice)",
    traceStorage: "Θ(n) educational event stream (excluded from kernel space)",
    notes: "Tracks five scalar variables: currentSum, currentStart, bestSum, bestStart, bestEnd.",
  },
  {
    key: "dp-table",
    label: "DP Table Kadane",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(n)",
    outputStorage: "Θ(1) index pair",
    traceStorage: "Θ(n) progressively revealed dp[] and starts[] table entries",
    notes: "Explicitly writes n DP slots and n start-index slots without peeking ahead.",
  },
  {
    key: "maximum-circular-subarray",
    label: "Circular Kadane (Fused Single-Pass)",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputStorage: "1 or 2 segments (Θ(1))",
    traceStorage: "Θ(n) fused state steps",
    notes: "Computes totalSum, linear max, and linear min in one traversal; rejects empty complements.",
  },
  {
    key: "prefix-minimum",
    label: "Prefix-Minimum Alternative",
    timeComplexity: "Θ(n)",
    auxiliarySpace: "Θ(1)",
    outputStorage: "Θ(1) index pair",
    traceStorage: "Θ(n)",
    notes: "Evaluates prefix - minimumPrefix before updating minimumPrefix to preserve nonemptiness.",
  },
  {
    key: "divide-and-conquer",
    label: "Divide & Conquer",
    timeComplexity: "Θ(n log n)",
    auxiliarySpace: "Θ(log n) call stack",
    outputStorage: "Θ(1) index pair",
    traceStorage: "Θ(n log n) recursion entry/return events",
    notes: "T(n) = T(floor(n/2)) + T(ceil(n/2)) + Θ(n) with logarithmic recursion stack.",
  },
  {
    key: "quadratic-brute-force",
    label: "Quadratic Enumeration",
    timeComplexity: "Θ(n²)",
    auxiliarySpace: "Θ(1)",
    outputStorage: "Θ(1) index pair",
    traceStorage: "Θ(n²) bounded candidate steps",
    notes: "Evaluates n(n+1)/2 candidates with running accumulation (1 read/add per candidate).",
  },
  {
    key: "cubic-brute-force",
    label: "Cubic Brute Force",
    timeComplexity: "Θ(n³)",
    auxiliarySpace: "Θ(1)",
    outputStorage: "Θ(1) index pair",
    traceStorage: "Θ(n³) bounded baseline comparison",
    notes: "Recomputes sums across n(n+1)/2 candidates via n(n+1)(n+2)/6 element reads and additions.",
  },
]

export function computeCandidateSubarrayCount(n: number): number {
  return (n * (n + 1)) / 2
}

export function computeCubicOperationCount(n: number): number {
  return (n * (n + 1) * (n + 2)) / 6
}

export function computeQuadraticOperationCount(n: number): number {
  return (n * (n + 1)) / 2
}

export function computeKadaneElementReads(n: number): number {
  return Math.max(0, n)
}
