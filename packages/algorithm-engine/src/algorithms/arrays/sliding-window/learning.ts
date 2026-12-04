import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const slidingWindowLearning: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.sliding-window"],
  learningObjectives: [
    "Derive rolling fixed-window updates S(i+1) = S(i) - A[i] + A[i+k] achieving Θ(n) time and Θ(1) workspace.",
    "Maintain frequency maps cleanly by deleting zero-frequency keys and tracking formed/matched character kinds.",
    "Recognize when non-negative preconditions apply (minimum-size subarray sum) and why negative numbers break contraction.",
    "Implement Unicode code-point substring windows (unique, at-most-K, exact-K, permutation, anagrams, minimum window, replacement).",
    "Prove amortized Θ(n) complexity of bounded circular monotonic deques for sliding window maximum and minimum.",
  ],
  relatedAlgorithmIds: [
    "two-pointers",
    "prefix-sum",
    "array-traversal",
    "difference-array",
  ],
  roadmapNodeIds: ["csf-sliding-window"],
  practiceExerciseIds: [
    "ex-sw-rolling-sum",
    "ex-sw-unique-substring",
    "ex-sw-min-window",
    "ex-sw-monotonic-deque",
  ],
  passiveReplayAwardsXp: false,
}
