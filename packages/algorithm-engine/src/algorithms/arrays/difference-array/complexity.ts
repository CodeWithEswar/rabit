import type { ComplexityDefinition } from "../../../core/contracts"

export const differenceArrayComplexity: ComplexityDefinition = {
  bestTime: "Θ(n + q)",
  averageTime: "Θ(n + q)",
  worstTime: "Θ(n + q)",
  auxiliarySpace: "Θ(n)",
  stable: true,
  inPlace: false,
  adaptive: false,
  online: true,
  recursive: false,
  strategy: "Discrete Difference & Boundary Cancellation",
  comparisonModel: "non-comparison",
  assumptions: [
    "1D construction: Θ(n) time, Θ(n) difference buffer; padded length n + 1 enforces ΣD = 0.",
    "Single validated range-update recording: Θ(1) time (2 boundary writes in padded or R < n-1 standard; 1 write when standard R = n - 1).",
    "Batch of q updates + final prefix reconstruction: Θ(n + q) vs Θ(n + Σk_i) direct updates (Θ(nq) on full-array updates).",
    "2D matrix construction & reconstruction: Θ(mn) time and storage; each 4-corner rectangle update records in Θ(1).",
  ],
  explanation:
    "Transforms contiguous range additions and rectangle updates into constant-time boundary writes in a discrete difference representation, recovering all elements afterward via cumulative prefix accumulation.",
}
