import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const dnfLearning: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.dutch-national-flag"],
  learningObjectives: [
    "Partition arrays into four regions [0, low), [low, mid), [mid, high + 1), [high + 1, n) using three coordinated pointers.",
    "Prove correctness via initialization, maintenance, and unknown-region termination U = high - mid + 1.",
    "Explain why mid must stay unchanged after swapping with high using the [1, 2, 0] counterexample.",
    "Derive exact comparison bounds 2n - L, pointer movements n + L, and swap read/write formulas n + 2S / 2S.",
    "Contrast in-place DNF instability ([2a, 2b, 0] -> [0, 2b, 2a]) against counting overwrites and stable O(n)-space buckets.",
    "Apply reusable three-way partitioning inside Quick Sort to handle duplicate-heavy inputs cleanly.",
  ],
  relatedAlgorithmIds: [
    "quick-sort",
    "counting-sort",
    "two-pointers",
    "array-reversal",
  ],
  roadmapNodeIds: ["csf-dutch-national-flag"],
  practiceExerciseIds: [
    "ex-dnf-mid-counterexample",
    "ex-dnf-region-invariant",
    "ex-dnf-stability",
    "ex-dnf-three-way-quicksort",
  ],
  passiveReplayAwardsXp: false,
}
