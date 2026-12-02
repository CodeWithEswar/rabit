import type { ComplexityDefinition } from "../../../core/contracts"

export const EXPONENTIAL_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1)",
  averageTime: "O(log(p + 2)) position-sensitive, Θ(log n) worst",
  worstTime: "Θ(log n)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  recursive: false,
  strategy: "exponential-range-expansion",
  comparisonModel: "comparison",
  explanation:
    "Inspects index 0, doubles expansion bound 1 -> 2 -> 4 -> 8 -> ... until array[bound] >= target or bound >= n, then delegates the narrow candidate interval [floor(bound / 2) + 1, min(bound, n - 1)] to bounded Binary Search. Achieves Θ(1) when array[0] matches, O(log(p + 2)) at matching position p, and Θ(log n) worst-case time in Θ(1) auxiliary space.",
  assumptions: [
    "Requires non-decreasing sorted input and O(1) random-access array indexing.",
    "Position-sensitive bound O(log(p + 2)) applies to matching index p (or insertion position when absent) because ~log2(p) doublings bracket an interval of width O(p) searched in O(log p) binary steps.",
    "First-occurrence mode retains logarithmic worst-case complexity while guaranteeing leftmost match discovery across expansion boundaries.",
    "Excludes O(n) sorted-order validation, input copies, nested event logs, and visualization metadata from auxiliary space.",
  ],
}
