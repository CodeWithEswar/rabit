import type { ComplexityDefinition } from "../../../core/contracts"

export const INTERSECTION_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Theta(1) shared heads · O(m + n + 1)",
  averageTime: "Theta(m + n + 1)",
  worstTime: "Theta(m + n + 1)",
  auxiliarySpace: "Theta(1) switching / alignment · Theta(m + 1) hash set",
  stable: true,
  inPlace: true,
  adaptive: true,
  online: false,
  recursive: false,
  strategy: "Two-pointer null-to-head distance equalization (a === b)",
  comparisonModel: "non-comparison",
  assumptions: [
    "Compares NodeId object identity (a === b), never scalar payload equality.",
    "Strictly read-only execution never mutates shared or prefix references.",
    "Pointer switching equalizes p + s + q steps vs q + s + p steps without length counting.",
  ],
  explanation:
    "Switching null pointers to the opposite list head aligns unequal prefix lengths in at most m + n + 1 iterations, discovering the first shared NodeId (or simultaneous null) in Θ(1) extra space.",
}
