import type { ComplexityDefinition } from "../../../core/contracts"

export const MERGE_SORTED_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Theta(1) (if either list is empty) · Omega(min(m, n))",
  averageTime: "Theta(m + n)",
  worstTime: "Theta(m + n)",
  auxiliarySpace: "Theta(1) iterative · Theta(m + n) recursive/copy",
  stable: true,
  inPlace: true,
  adaptive: true,
  online: false,
  recursive: false,
  strategy: "Two-pointer stable reference merge (a.value <= b.value)",
  comparisonModel: "comparison",
  assumptions: [
    "Inputs A and B are disjoint nondecreasing linear singly linked lists.",
    "Tail suffix attachment finishes remaining nodes in Θ(1) without extra comparisons.",
    "Copy-based variant allocates m + n new nodes strictly for educational comparison.",
  ],
  explanation:
    "Comparing heads and breaking ties with a.value <= b.value finalizes one node per comparison in Θ(m + n) time and Θ(1) auxiliary space iteratively.",
}
