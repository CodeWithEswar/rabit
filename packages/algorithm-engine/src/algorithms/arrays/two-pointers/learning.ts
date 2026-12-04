import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const twoPointersLearning: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.two-pointers"],
  learningObjectives: [
    "Apply opposite-direction convergence, same-direction fast/slow scans, and dual-array merge pointers to cut O(n^2) loops down to O(n).",
    "Verify sorted-order invariants before searching pair sums, 3Sum triplets, sorted intersections, and magnitude-ordered squares.",
    "Execute in-place compaction (deduplication, target removal, move zeroes) in O(1) space while preserving relative non-target order.",
    "Explain why advancing the shorter boundary proves greedy optimality for Container With Most Water and O(1)-space Trapping Rain Water.",
    "Use Floyd's tortoise-and-hare algorithm to detect cycles, locate exact entry nodes, and measure cycle lengths in O(1) space.",
  ],
  relatedAlgorithmIds: [
    "array-reversal",
    "array-deletion",
    "prefix-sum",
    "suffix-sum",
    "binary-search",
  ],
  roadmapNodeIds: ["csf-two-pointers"],
  practiceExerciseIds: [
    "ex-tp-pair-sum",
    "ex-tp-compaction",
    "ex-tp-container-water",
    "ex-tp-floyd-cycle",
  ],
  passiveReplayAwardsXp: false,
}
