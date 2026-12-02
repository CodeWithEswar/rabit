import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface HeapSortPracticeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const HEAP_SORT_PRACTICE_QUESTIONS: readonly HeapSortPracticeQuestion[] = [
  {
    id: "heap-violation-node",
    prompt: "In a max-heap array [90, 70, 40, 15, 30, 55, 10], which parent-child pair violates the max-heap invariant?",
    options: [
      "90 -> 70 (indices 0 -> 1)",
      "40 -> 55 (indices 2 -> 5)",
      "70 -> 15 (indices 1 -> 3)",
      "90 -> 40 (indices 0 -> 2)",
    ],
    correctIndex: 1,
    explanation: "At index 2, parent 40 has left child a[2*2 + 1] = a[5] = 55, and 40 < 55 violates a[parent(i)] >= a[i].",
  },
  {
    id: "floyd-bottom-up-cost",
    prompt: "Why does Floyd's bottom-up heap construction run in Theta(n) time instead of Theta(n log n)?",
    options: [
      "Because all elements near the root are skipped automatically.",
      "Because half the nodes are leaves with height 0, and node count shrinks geometrically as sift height h grows: sum(nodes at height h * h) = O(n).",
      "Because sift-down stops after only 1 swap per internal node.",
      "Because it allocates an O(n) auxiliary tree that merges pairs in O(1).",
    ],
    correctIndex: 1,
    explanation: "Leaves require zero comparisons, and nodes at height h have at most n / 2^(h+1) members with at most h sift steps, summing to O(n).",
  },
  {
    id: "heap-stability-all-equal",
    prompt: "What output order does canonical max-heap Heap Sort produce on identity-tagged [2A, 2B, 1]?",
    options: [
      "[1, 2A, 2B] because ties keep original order",
      "[1, 2B, 2A] because root extraction swaps position [0] with the end slot, inverting equal elements",
      "[2A, 2B, 1] because equal elements never swap",
      "[2B, 1, 2A] because sift-down always picks right children",
    ],
    correctIndex: 1,
    explanation: "Initial max-heap is [2A, 2B, 1]. First extraction swaps [0]=2A with [2]=1 -> [1, 2B | 2A]. Restoring [1, 2B] puts 2B at root, then extracting swaps 2B to [1] -> [1, 2B, 2A].",
  },
  {
    id: "heap-sorted-direction",
    prompt: "With canonical in-place extraction to the end of the active heap [0, heapSize), what order does Min-Heap Sort produce?",
    options: [
      "Ascending order, because the minimum moves to the front",
      "Descending order, because each minimum root is extracted into the growing right suffix [heapSize, n)",
      "Random order, because min-heaps are only priority queues",
      "Unchanged input order",
    ],
    correctIndex: 1,
    explanation: "Swapping the minimum root into the final active position places the smallest values from right to left, yielding descending order.",
  },
] as const

export const HEAP_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["sorting/fundamentals", "complexity/asymptotic-notation"],
  learningObjectives: [
    "heap-sort-bottom-up-construction",
    "heap-sort-iterative-sift-down",
    "heap-sort-root-extraction-boundary",
  ],
  relatedAlgorithmIds: ["quick-sort", "merge-sort", "selection-sort"],
  roadmapNodeIds: ["sorting-heap-sort", "sorting-divide-conquer"],
  practiceExerciseIds: [
    "heap-index-prediction",
    "heap-property-check",
    "heap-sift-candidate",
    "heap-extraction-state",
  ],
  passiveReplayAwardsXp: false,
}
