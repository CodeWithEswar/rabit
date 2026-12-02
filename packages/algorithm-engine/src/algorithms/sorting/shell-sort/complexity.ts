import type { ComplexityDefinition } from "../../../core/contracts"

export const SHELL_SORT_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(n log n) typical on sorted inputs (gap-count × linear scan)",
  averageTime: "Depends on gap sequence (empirical ~O(n^1.25) to O(n log² n))",
  worstTime: "Θ(n²) Shell / O(n^(3/2)) Knuth & Hibbard",
  auxiliarySpace: "Θ(1)",
  stable: false,
  inPlace: true,
  adaptive: true,
  online: false,
  recursive: false,
  strategy: "gap-based-insertion",
  comparisonModel: "comparison",
  assumptions: [
    "In-place shift-based h-gapped insertion sort requiring only O(1) auxiliary variables (key, i, j, gap).",
    "Adaptive work decreases when input inversions are few or limited to small offsets, though multi-gap schedules still verify h-sortedness per pass rather than guaranteeing universal O(n) best-case time.",
    "Unstable because long-distance h-gapped shifts can jump a smaller element behind an equal key across disparate remainder subarrays.",
    "Worst-case time depends strictly on the gap schedule: Shell halving hits Θ(n²) on adversarial parity layouts, whereas Knuth (3h+1) and Hibbard (2^k - 1) achieve O(n^(3/2)).",
  ],
  explanation:
    "Shell Sort generalizes Insertion Sort by pre-sorting elements separated by a decreasing gap sequence h_1 > h_2 > ... > h_k = 1. Early large-gap passes rapidly eliminate long-range inversions so the final h = 1 pass operates on a nearly sorted array.",
}
