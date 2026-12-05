import type { ComplexityDefinition } from "../../../core/contracts"

export const CYCLE_REMOVAL_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Theta(n + 1) (linear / no cycle) or Theta(mu + lambda)",
  averageTime: "Theta(mu + lambda)",
  worstTime: "Theta(n + 1)",
  auxiliarySpace: "Theta(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "Floyd detection + entry discovery + cycle-closing predecessor repair",
  comparisonModel: "non-comparison",
  assumptions: [
    "Restricted to singly linked structures (linear, lasso, or intentional circular singly with confirmation).",
    "Exact kernel reads when cyclic: 3t + 2mu + lambda; exactly 1 node next-reference write; 0 allocations/releases.",
    "Although only one edge is updated, discovering the closing predecessor requires Θ(μ + λ) traversal.",
  ],
  explanation:
    "Removes the cycle cleanly by locating the closing predecessor whose next link targets the cycle entry and setting predecessor.next = null while preserving every node identity, value, and address.",
}
