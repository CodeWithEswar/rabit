import type { ComplexityDefinition } from "../../../core/contracts"

export const REMOVE_NTH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Theta(n + 1)",
  averageTime: "Theta(n + 1)",
  worstTime: "Theta(n + 1)",
  auxiliarySpace: "Theta(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "Fixed-gap fast & slow pointers / Two-pass counting",
  comparisonModel: "non-comparison",
  assumptions: [
    "Input is a linear singly linked list with 1 <= N <= L.",
    "One-pass maintains fastIndex - slowIndex = N until fast.next === null.",
    "Both strategies preserve surviving node identities and simulated addresses.",
  ],
  explanation:
    "Pre-advancing fast by N links establishes a fixed N-node offset so synchronized stepping stops slow strictly at the predecessor (or detects fast === null for head removal) in Θ(L + 1) time and Θ(1) space.",
}
