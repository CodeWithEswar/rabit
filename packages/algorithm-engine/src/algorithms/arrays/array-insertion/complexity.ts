import type { ComplexityDefinition } from "../../../core/contracts"

export const ARRAY_INSERTION_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) (end with spare capacity)",
  averageTime: "Θ(n + 1)",
  worstTime: "Θ(n + 1) (beginning or resizing)",
  auxiliarySpace: "Θ(1) spare · Θ(C') resize",
  inPlace: true,
  stable: true,
  adaptive: false,
  recursive: false,
  online: false,
  comparisonModel: "non-comparison",
  strategy: "right-shift-capacity-insertion",
}
