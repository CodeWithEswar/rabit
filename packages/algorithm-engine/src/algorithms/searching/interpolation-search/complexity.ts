import type { ComplexityDefinition } from "../../../core/contracts"

export const INTERPOLATION_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1)",
  averageTime: "O(log log n) (uniform distribution, any-match)",
  worstTime: "Θ(n)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  recursive: false,
  strategy: "value-estimation",
  comparisonModel: "comparison",
  explanation:
    "Estimates the target index inside a sorted numeric array using linear value interpolation low + floor(((target - a[low]) * (high - low)) / (a[high] - a[low])). Reaches Θ(1) on exact arithmetic progressions, O(log log n) expected time under suitable uniform-distribution assumptions in standard any-match mode, and degrades to Θ(n) on strongly skewed arrays.",
  assumptions: [
    "Requires non-decreasing sorted numeric input and O(1) random-access indexing.",
    "Expected O(log log n) bound holds only under appropriate uniform value-distribution models and standard any-match searching — not arbitrary sorted input.",
    "First-occurrence mode continues shrinking high = position - 1 after finding a match, so additional iterations may run even after locating target.",
    "Excludes O(n) sorted-input validation, input copies, visualization formula/graph snapshots, and event trace storage.",
  ],
}
