import type { ComplexityDefinition } from "../../../core/contracts"

export const ARRAY_TRAVERSAL_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) (empty) · Θ(⌈n / s⌉) non-empty",
  averageTime: "Θ(n) full · Θ(1 + ⌈n / s⌉) strided",
  worstTime: "Θ(n) full · Θ(1 + ⌈n / s⌉) strided",
  auxiliarySpace: "Θ(1) kernel",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: true,
  recursive: false,
  strategy: "sequential-stride-traversal",
  comparisonModel: "non-comparison",
  assumptions: [
    "Iterative traversal kernel inspects k = ceil(n / s) elements in O(1) auxiliary variables; trace history stores O(k) UI snapshots.",
    "Visit-only, sum, count, and average perform 0 key comparisons; min/max perform max(0, k - 1) comparisons; count-matching performs k equality comparisons.",
    "Input array remains strictly immutable across forward, reverse, and strided scans (0 array writes).",
  ],
  explanation:
    "Full traversal inspects all n elements once in T(n) = c₀ + c₁n = Θ(n) time and Θ(1) kernel auxiliary space. Using positive stride s >= 1 inspects k = ceil(n / s) elements in Θ(1 + ceil(n / s)) time without altering the asymptotic complexity of full coverage.",
}
