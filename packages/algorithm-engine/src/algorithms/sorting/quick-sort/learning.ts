import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface QuickSortPracticeQuestion {
  id: string
  topic: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const QUICK_SORT_PRACTICE_QUESTIONS: readonly QuickSortPracticeQuestion[] =
  [
    {
      id: "qs-q1",
      topic: "Worst-case pivot degeneration",
      prompt:
        "Under canonical Lomuto partitioning with a last-element pivot, which input triggers Θ(n²) worst-case comparisons and linear O(n) stack depth?",
      options: [
        "Strictly ascending, descending, or all-equal arrays (one child gets n - 1 items and the other gets 0)",
        "Only arrays whose elements alternate high and low values",
        "Any array of length equal to a power of two",
        "Random permutations with unique values",
      ],
      correctIndex: 0,
      explanation:
        "When the pivot is the largest/smallest item—or when all keys are equal and scanned with a[j] <= pivot—every partition puts n - 1 items on one side and 0 on the other, giving C(n) = n(n - 1)/2.",
    },
    {
      id: "qs-q2",
      topic: "Lomuto loop invariant",
      prompt:
        "During scanning before checking a[j] in [lo, hi), what invariant holds for the regions created by pointers i and j?",
      options: [
        "[lo, i) holds values <= pivot, [i, j) holds values > pivot, and [j, hi - 1) is unprocessed",
        "[lo, i) holds sorted items and [i, j) holds unsorted duplicates",
        "Both [lo, i) and [i, j) are guaranteed to be internally sorted",
        "[i, hi - 1) holds values <= pivot while [lo, i) holds values > pivot",
      ],
      correctIndex: 0,
      explanation:
        "Lomuto scanning maintains values <= pivot in [lo, i) and values > pivot in [i, j), without internally sorting either partition yet.",
    },
    {
      id: "qs-q3",
      topic: "Final pivot exclusion",
      prompt:
        "After Lomuto partition swaps the pivot into final index p, what half-open ranges are passed to the recursive calls?",
      options: [
        "[lo, p) and [p + 1, hi) — excluding the finalized pivot at [p]",
        "[lo, p] and [p, hi) — including p in both subcalls",
        "[lo, p - 1) and [p, hi)",
        "[0, p) and [p + 1, n)",
      ],
      correctIndex: 0,
      explanation:
        "The pivot at [p] is strictly between [lo, p) (<= pivot) and [p + 1, hi) (> pivot), so it already occupies its final sorted slot and must be excluded to keep subproblems strictly smaller.",
    },
    {
      id: "qs-q4",
      topic: "All-equal input under random pivot",
      prompt:
        "Does choosing a uniform random pivot avoid Θ(n²) work on an all-equal array [4, 4, 4, 4, ...] with two-way Lomuto partitioning (a[j] <= pivot)?",
      options: [
        "No — every element satisfies <= pivot, so i always advances to hi - 1 regardless of which index was picked",
        "Yes — random sampling guarantees a 50/50 split on identical values",
        "Yes — random pivots automatically skip equal swaps in O(n) total comparisons",
        "Only if median-of-three is used instead of random selection",
      ],
      correctIndex: 0,
      explanation:
        "All elements equal the pivot, so a[j] <= pivot is true on every step; only a three-way partition (Dutch National Flag) splits equal keys into O(n) time.",
    },
    {
      id: "qs-q5",
      topic: "Instability & space trade-off",
      prompt:
        "Why is canonical Lomuto Quick Sort unstable and what is its auxiliary space complexity?",
      options: [
        "Long-distance swaps can jump equal elements past one another; partitioning is O(1) extra buffer, while recursion uses O(log n) typical and Θ(n) worst-case stack frames",
        "It is stable because <= preserves duplicate order, and uses O(1) total stack + heap space",
        "It requires O(n) auxiliary merge buffers during partition swaps",
        "It uses O(1) worst-case stack space regardless of pivot choice",
      ],
      correctIndex: 0,
      explanation:
        "Partitioning swaps across distance can reverse equal elements (e.g. [2A, 2B, 1] -> [1, 2B, 2A]), and although partitioning swaps in-place, the call stack consumes Θ(n) frames in the worst case.",
    },
    {
      id: "qs-q6",
      topic: "Self-swap accounting",
      prompt:
        "When a[j] <= pivot and i equals j during Lomuto scanning, what should happen?",
      options: [
        "Skip the physical swap and 2 array writes, and simply advance boundary i++",
        "Always count 1 swap and 2 writes even though i === j",
        "Skip advancing i so the element stays unprocessed",
        "Halt partitioning immediately",
      ],
      correctIndex: 0,
      explanation:
        "Swapping an index with itself performs no data movement; canonical tracking advances boundary i without incrementing physical swap or write counters.",
    },
  ]

export const QUICK_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "docs.algorithms.sorting.fundamentals",
    "docs.data-structures.arrays.introduction",
    "docs.algorithms.complexity.asymptotic-notation",
  ],
  learningObjectives: [
    "Trace half-open Lomuto partitioning [lo, hi) with boundary pointer i, scan pointer j, and pivot placement p.",
    "Verify the loop invariant [lo, i) <= pivot and [i, j) > pivot across swaps, self-swaps, and final pivot placement.",
    "Compare first, last, middle, seeded-random, and median-of-three pivot strategies across balanced vs degenerate inputs.",
    "Contrast Quick Sort (unbalanced tree, unstable, O(1) buffer, O(log n)–O(n) stack) against Merge Sort.",
  ],
  relatedAlgorithmIds: ["merge-sort", "insertion-sort", "selection-sort", "bubble-sort"],
  roadmapNodeIds: ["sorting-basics"],
  practiceExerciseIds: ["qs-q1", "qs-q2", "qs-q3", "qs-q4", "qs-q5", "qs-q6"],
  passiveReplayAwardsXp: false,
}
