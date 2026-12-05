import type { ComplexityDefinition } from "../../../core/contracts"

export const LINKED_LIST_REVERSAL_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(n + 1) iterative/circular/doubly · O(n) sublist",
  averageTime: "Θ(n + 1)",
  worstTime: "Θ(n + 1)",
  auxiliarySpace: "Θ(1) iterative · Θ(n + 1) recursive stack",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: true,
  strategy: "pointer-direction-reversal",
  comparisonModel: "non-comparison",
  assumptions: [
    "Iterative singly, doubly, circular-singly, and circular-doubly kernels execute 0 node allocations and 0 releases.",
    "Canonical full iterative singly kernel executes exact n visits, n next-reads, and n next-writes (n >= 1); doubly executes n reads and n writes on both next and prev.",
    "Recursive singly reversal requires Θ(n + 1) call-stack frames proportional to chain length, so it is NOT constant auxiliary space.",
    "Sublist reversal [start, end) takes Θ(start + k) pointer work where k = end - start.",
  ],
  explanation:
    "In-place reversal flips actual node reference fields rather than copying or reversing an array of values, preserving every original NodeId and simulated address.",
}
