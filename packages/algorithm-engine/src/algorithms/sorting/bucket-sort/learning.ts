import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface BucketSortPracticeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const BUCKET_SORT_PRACTICE_QUESTIONS: readonly BucketSortPracticeQuestion[] = [
  {
    id: "bucket-worst-case-occupancy",
    prompt:
      "For 8 elements partitioned into 4 buckets with local Insertion Sort, which bucket occupancy distribution produces the highest worst-case local comparison bound?",
    options: ["A: [2, 2, 2, 2]", "B: [4, 2, 1, 1]", "C: [8, 0, 0, 0]"],
    correctIndex: 2,
    explanation:
      "Worst-case comparisons follow sum(n_i(n_i - 1)/2): C yields 8*7/2 = 28 comparisons, compared to B (6+1=7) and A (4).",
  },
  {
    id: "bucket-stability-condition",
    prompt:
      "Why does equal-width Bucket Sort preserve global stability for duplicate integers such as [42A, 12A, 42B, 35A, 12B, 42C]?",
    options: [
      "Because equal values hash to adjacent buckets",
      "Because equal keys always map to the same bucket in encounter order, and nested Insertion Sort uses strict '>' (never '>='), keeping ties intact during collection",
      "Because empty-domain buckets absorb duplicate elements",
      "Because range scanning sorts duplicates before distribution",
    ],
    correctIndex: 1,
    explanation:
      "Equal keys yield identical bucket indices, FIFO push preserves encounter order, and strict greater-than in Insertion Sort preserves that order.",
  },
  {
    id: "bucket-singleton-skip",
    prompt:
      "When a bucket receives 0 or 1 elements during distribution, what does the nested sorting step do?",
    options: [
      "Runs a placeholder self-comparison so every bucket has equal cost",
      "Skips local Insertion Sort completely with zero comparisons or shifts",
      "Merges the bucket with its right neighbor",
      "Re-partitions the entire array range",
    ],
    correctIndex: 1,
    explanation:
      "Arrays of length 0 or 1 are vacuously sorted; emitting a skip event avoids fabricated comparisons or shifts.",
  },
  {
    id: "bucket-count-tradeoff",
    prompt:
      "Increasing the bucket count k on an evenly spread dataset typically causes what trade-off?",
    options: [
      "Fewer local comparisons inside each bucket, at the cost of allocating and scanning more bucket containers",
      "Both fewer buckets and quadratic expected comparisons",
      "Unbounded recursion stack growth",
      "Loss of stability on negative integers",
    ],
    correctIndex: 0,
    explanation:
      "More buckets shrink expected occupancy n/k (lowering quadratic local work) while adding O(k) allocation and empty-bucket traversal cost.",
  },
] as const

export const BUCKET_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["sorting/fundamentals", "complexity/asymptotic-notation"],
  learningObjectives: [
    "bucket-sort-range-partitioning",
    "bucket-sort-nested-insertion",
    "bucket-sort-distribution-variance",
  ],
  relatedAlgorithmIds: ["counting-sort", "radix-sort", "insertion-sort"],
  roadmapNodeIds: ["sorting-bucket-sort", "sorting-non-comparison"],
  practiceExerciseIds: [
    "bucket-mapping-formula",
    "bucket-range-boundary",
    "bucket-distribution-order",
    "bucket-local-insertion",
    "bucket-complexity-bound",
  ],
  passiveReplayAwardsXp: false,
}
