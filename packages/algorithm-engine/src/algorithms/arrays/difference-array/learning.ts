import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const differenceArrayLearning: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.difference-array"],
  learningObjectives: [
    "Construct standard (n) and sentinel-padded (n + 1, sum D = 0) difference arrays using adjacent discrete differences.",
    "Record inclusive [L, R] and half-open [L, R) range additions and subtractions in Θ(1) using boundary cancellation.",
    "Recover updated arrays via prefix reconstruction in Θ(n) and understand deferred vs eager materialization.",
    "Apply interval coverage and maximum overlap sweeps on zero-initialized difference buffers in Θ(n + q).",
    "Extend difference arrays to two-dimensional (m + 1) × (n + 1) matrices with 4-corner inclusion-exclusion rectangle updates.",
  ],
  relatedAlgorithmIds: [
    "prefix-sum",
    "suffix-sum",
    "array-traversal",
    "array-rotation",
  ],
  roadmapNodeIds: ["csf-difference-array"],
  practiceExerciseIds: [
    "ex-diff-padded-sentinel",
    "ex-diff-boundary-update",
    "ex-diff-overlap-coverage",
    "ex-diff-2d-four-corners",
  ],
  passiveReplayAwardsXp: false,
}
