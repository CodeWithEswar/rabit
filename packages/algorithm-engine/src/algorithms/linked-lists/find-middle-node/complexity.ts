import type { ComplexityDefinition } from "../../../core/contracts"

export const FIND_MIDDLE_NODE_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Theta(n + 1) (1 ref read on singleton; 0 on empty)",
  averageTime: "Theta(n + 1)",
  worstTime: "Theta(n + 1)",
  auxiliarySpace: "Theta(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "Two-pointer fast/slow (tortoise and hare) & two-pass counting",
  comparisonModel: "non-comparison",
  assumptions: [
    "Applies to acyclic linear singly or linear doubly linked lists (forward next links).",
    "Exact next-reference reads: n + floor(n / 2) for second middle; n + max(0, floor((n - 1) / 2)) for first middle.",
    "Both Fast/Slow and Two-Pass counting execute the exact same number of next-reference reads under matching policy.",
  ],
  explanation:
    "Fast advances 2 links per iteration (with fast.next cached) while slow advances 1 link, avoiding a separate counting pass while preserving Θ(n + 1) time and Θ(1) workspace.",
}
