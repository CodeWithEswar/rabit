import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const kadaneLearning: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.kadane"],
  learningObjectives: [
    "Formulate optimal substructure dp[i] = max(A[i], dp[i - 1] + A[i]) and prove correctness by induction.",
    "Distinguish dynamic programming table Θ(n) storage from scalar space-optimized Θ(1) Kadane.",
    "Interpret restart decisions as greedy elimination of negative prefixes (A[i] > current + A[i] iff current < 0).",
    "Reconstruct deterministic earliest-start, earliest-end half-open ranges [start, endExclusive) without rescanning.",
    "Derive Circular Kadane via T - m with fused single-pass traversal and reject empty complements on all-negative inputs.",
    "Compare Kadane against Prefix-Minimum (Θ(n)), Divide & Conquer (Θ(n log n)), Quadratic (Θ(n²)), and Cubic (Θ(n³)) approaches.",
  ],
  relatedAlgorithmIds: [
    "prefix-sum",
    "sliding-window",
    "two-pointers",
    "array-traversal",
  ],
  roadmapNodeIds: ["csf-kadane"],
  practiceExerciseIds: [
    "ex-kadane-transition",
    "ex-kadane-all-negative",
    "ex-kadane-circular-complement",
    "ex-kadane-divide-conquer",
  ],
  passiveReplayAwardsXp: false,
}
