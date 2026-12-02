import type { ComplexityDefinition } from "../../../core/contracts"

export const JUMP_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1)",
  averageTime: "Θ(n/m + m), Θ(√n) for m ≈ √n",
  worstTime: "Θ(n/m + m), Θ(√n) for m ≈ √n",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  recursive: false,
  strategy: "block-search",
  comparisonModel: "comparison",
  explanation:
    "Partitions a sorted random-access array of n elements into blocks of width m (defaulting to floor(sqrt(n))), advances across block endpoints in ceil(n/m) steps, then scans at most m elements inside the single candidate block for Θ(1) auxiliary space and Θ(sqrt(n)) worst-case time.",
  assumptions: [
    "Requires non-decreasing sorted input and O(1) random-access array indexing.",
    "Upper bound P(n, m) <= ceil(n / m) + m assumes the jump step m = floor(sqrt(n)) (minimum continuous cost of f(m) = n/m + m at m = sqrt(n)).",
    "Excludes O(n) sorted-order validation, copy inputs, visualization block metadata, and execution event trace storage.",
  ],
}
