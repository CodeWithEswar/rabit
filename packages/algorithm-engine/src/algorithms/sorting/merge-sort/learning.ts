import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface MergeSortPracticeQuestion {
  id: string
  topic: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const MERGE_SORT_PRACTICE_QUESTIONS: readonly MergeSortPracticeQuestion[] =
  [
    {
      id: "ms-q1",
      topic: "Exact structural counts",
      prompt:
        "For any nonempty array of length n = 16, how many total recursive calls and completed merges does top-down Merge Sort perform?",
      options: [
        "31 recursive calls (2n - 1) and 15 completed merges (n - 1)",
        "16 recursive calls and 16 completed merges",
        "15 recursive calls and 31 completed merges",
        "64 recursive calls and 32 merges",
      ],
      correctIndex: 0,
      explanation:
        "A binary split tree over n = 16 leaves always has 16 leaf base cases and 15 internal merge nodes: 2n - 1 = 31 recursive calls total.",
    },
    {
      id: "ms-q2",
      topic: "Stable tie rule",
      prompt:
        "When merging left buffer head 4A and right buffer head 4B with equal values, which condition keeps Merge Sort stable?",
      options: [
        "Use `left[i] <= right[j]` so left buffer ties select 4A before 4B",
        "Use strict `left[i] < right[j]` so right buffer ties advance first",
        "Swap buffer heads only when remainder copying begins",
        "Sort the right buffer twice after recursive return",
      ],
      correctIndex: 0,
      explanation:
        "Elements in the left range `[lo, mid)` preceded elements in `[mid, hi)` originally; selecting left on equality (`<=`) guarantees 4A lands before 4B.",
    },
    {
      id: "ms-q3",
      topic: "Auxiliary memory peak",
      prompt:
        "What is the peak logical auxiliary buffer allocation during top-down depth-first Merge Sort on an array of length n = 8?",
      options: [
        "8 logical buffer slots (at the final root merge of [0, 4) and [4, 8))",
        "24 slots held simultaneously across all recursion levels",
        "O(1) slots because buffers never get copied",
        "4 slots maximum because buffers release before copying",
      ],
      correctIndex: 0,
      explanation:
        "Only one merge runs at a time, and each child buffer pair is released before returning to the parent. Peak simultaneous auxiliary slots equal n at the root merge.",
    },
    {
      id: "ms-q4",
      topic: "Remainder copying",
      prompt:
        "Why does Merge Sort perform zero element ordering comparisons when flushing remaining elements after one buffer is exhausted?",
      options: [
        "Each individual buffer is already sorted and strictly larger than everything written so far",
        "Remaining elements are always identical duplicates",
        "The base-case check already sorted the remainder in the parent frame",
        "Remainder writes happen in-place without reading buffers",
      ],
      correctIndex: 0,
      explanation:
        "Because both subarrays are already recursively sorted, all unconsumed items in the remaining buffer belong sequentially at the tail of `[lo, hi)`.",
    },
    {
      id: "ms-q5",
      topic: "Recurrence relation",
      prompt:
        "Which recurrence accurately models top-down Merge Sort for general n >= 2 including odd input sizes?",
      options: [
        "T(n) = T(floor(n / 2)) + T(ceil(n / 2)) + Theta(n)",
        "T(n) = T(n - 1) + Theta(1)",
        "T(n) = 2T(n - 1) + Theta(n)",
        "T(n) = T(n / 2) + Theta(log n)",
      ],
      correctIndex: 0,
      explanation:
        "Splitting half-open ranges `[lo, hi)` at `mid = lo + floor((hi - lo) / 2)` creates left size `floor(n / 2)` and right size `ceil(n / 2)`, merging in linear Theta(n) time -> Theta(n log n).",
    },
    {
      id: "ms-q6",
      topic: "Non-adaptive trade-off",
      prompt:
        "How does canonical top-down Merge Sort without early merge skipping behave on an already sorted array [1..8]?",
      options: [
        "It still recurses to base cases, performs all 7 merges, and writes all 24 output positions",
        "It detects sorted order at depth 0 and finishes in 0 merges",
        "It degrades to O(n²) comparisons",
        "It executes in O(1) auxiliary space",
      ],
      correctIndex: 0,
      explanation:
        "Conventional Merge Sort always divides recursively and merges halves without pre-checking `a[mid - 1] <= a[mid]`, guaranteeing Θ(n log n) comparisons across best, average, and worst inputs.",
    },
  ]

export const MERGE_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "docs.algorithms.sorting.fundamentals",
    "docs.data-structures.arrays.introduction",
    "docs.algorithms.complexity.asymptotic-notation",
  ],
  learningObjectives: [
    "Trace depth-first recursive division using half-open ranges `[lo, mid)` and `[mid, hi)`.",
    "Distinguish local buffer pointers `i`, `j` from the global main-array write pointer `k` during merging.",
    "Observe peak auxiliary memory Θ(n) and stack depth Θ(log n) across allocation and release events.",
    "Verify left-first tie stability (`left[i] <= right[j]`) and compare Θ(n log n) growth against quadratic sorts.",
  ],
  relatedAlgorithmIds: ["insertion-sort", "selection-sort", "bubble-sort"],
  roadmapNodeIds: ["sorting-basics"],
  practiceExerciseIds: [
    "merge-sort-midpoint-calc",
    "merge-sort-step-predict",
    "merge-sort-stability-tie",
    "merge-sort-stack-trace",
    "merge-sort-quiz",
  ],
  passiveReplayAwardsXp: false,
}
