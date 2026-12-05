import type { ComplexityDefinition } from "../../../core/contracts"

export const CYCLE_DETECTION_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Theta(n + 1) (linear / self-loop) or Theta(mu + lambda)",
  averageTime: "Theta(mu + lambda) Floyd | Expected Theta(n + 1) Visited Map",
  worstTime: "Theta(n + 1) across distinct reachable nodes",
  auxiliarySpace: "Theta(1) Floyd | Theta(n + 1) Visited Map",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "Floyd's tortoise & hare (modular meeting + entry + length) vs. Visited Map",
  comparisonModel: "non-comparison",
  assumptions: [
    "Identity equality tests NodeId equality rather than payload value.",
    "Visited-map time complexity assumes O(1) expected hash-table lookup and O(n) storage.",
    "Validation, trace storage, and visualizer state are excluded from kernel complexity.",
  ],
  explanation:
    "Floyd detection checks pointer identity strictly after advancing slow (+1) and fast (+2), guaranteeing collision in Θ(μ + λ) time and Θ(1) workspace; Phase 2 resets seeker = head to locate the entry in μ steps.",
}
