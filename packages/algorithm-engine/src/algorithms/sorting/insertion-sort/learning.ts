import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface InsertionSortPracticeQuestion {
  id: string
  topic: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const INSERTION_SORT_PRACTICE_QUESTIONS: readonly InsertionSortPracticeQuestion[] =
  [
    {
      id: "is-q1",
      topic: "Shift vs swap",
      prompt:
        "Why does canonical Insertion Sort hold `key = a[i]` outside the array and shift elements right instead of performing full pair swaps?",
      options: [
        "Each shift executes 1 array write instead of 3 temporary assignments per swap, cutting writes roughly by a third",
        "Shifting changes worst-case time complexity from O(n²) to O(n log n)",
        "Because swapping cannot sort arrays containing negative integers",
        "Because shifting skips comparing a[j] with key altogether",
      ],
      correctIndex: 0,
      explanation:
        "Shifting moves a[j] -> a[j + 1] with a single write per inversion and performs just one final key write per pass (I + n - 1 total writes).",
    },
    {
      id: "is-q2",
      topic: "Best-case adaptiveness",
      prompt:
        "How many element comparisons and shifts does canonical shift-based Insertion Sort perform on an already sorted array [1, 2, 3, 4, 5]?",
      options: [
        "4 comparisons, 0 shifts, 4 insertion writes",
        "10 comparisons, 0 shifts, 0 writes",
        "4 comparisons, 4 shifts, 4 writes",
        "0 comparisons, 0 shifts, 0 writes",
      ],
      correctIndex: 0,
      explanation:
        "Each pass i = 1..4 checks a[i - 1] > key once, finds it false, shifts 0 times, and writes key back at a[i]. Best time is O(n).",
    },
    {
      id: "is-q3",
      topic: "Inversion count",
      prompt:
        "What exact quantity equals the total number of rightward shifts performed by Insertion Sort on any input array?",
      options: [
        "The number of inversions I = |{(p, q) : p < q and a[p] > a[q]}|",
        "Always n(n - 1) / 2 regardless of initial order",
        "Half the number of duplicate values in the array",
        "The number of passes n - 1",
      ],
      correctIndex: 0,
      explanation:
        "Each shift moves a[j] strictly across held key when a[j] > key, removing one inversion pair without reordering remaining equal pairs.",
    },
    {
      id: "is-q4",
      topic: "Stability condition",
      prompt:
        "Suppose [4A, 2A, 4B, 2B] is sorted using Insertion Sort. What guarantees that 4A stays before 4B?",
      options: [
        "The inner loop uses strict greater-than (a[j] > key), so an equal predecessor stops shifting",
        "Because duplicates trigger an early exit before pass 2",
        "Because Insertion Sort uses an O(n) auxiliary merge buffer",
        "Because elements in the sorted prefix can never move afterward",
      ],
      correctIndex: 0,
      explanation:
        "Using strict a[j] > key means a[j] == key terminates the while loop, inserting 4B after 4A rather than jumping over it.",
    },
    {
      id: "is-q5",
      topic: "Prefix semantics",
      prompt:
        "Unlike Selection Sort, what is true about elements inside Insertion Sort's sorted prefix a[0..k - 1] after pass k?",
      options: [
        "They are sorted relative to one another, though later keys may shift them further right",
        "Every element in a[0..k - 1] is guaranteed to sit at its final global index",
        "They represent the k largest elements moved to the suffix",
        "They are discarded into a separate output array",
      ],
      correctIndex: 0,
      explanation:
        "Insertion Sort grows a locally ordered prefix without inspecting future unprocessed elements, so smaller later values shift existing prefix elements right.",
    },
    {
      id: "is-q6",
      topic: "Short-circuit boundary",
      prompt:
        "When the key is smaller than every earlier element in a[0..i - 1], what stops the while loop safely before any out-of-bounds read?",
      options: [
        "Short-circuit evaluation of j >= 0 before reading a[j]",
        "Sentinel padding written to a[-1]",
        "Reversing the array before scanning",
        "Counting swaps = 0 to exit the outer loop",
      ],
      correctIndex: 0,
      explanation:
        "When j decrements to -1, short-circuit evaluation fails j >= 0 first, preventing out-of-bounds access and placing key at a[-1 + 1] = a[0].",
    },
  ]

export const INSERTION_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "docs.algorithms.sorting.fundamentals",
    "docs.data-structures.arrays.introduction",
    "docs.algorithms.complexity.asymptotic-notation",
  ],
  learningObjectives: [
    "Trace key extraction, backward scanning (j = i - 1..0), and rightward element shifting cleanly.",
    "Relate total shifts directly to the array's initial inversion count I.",
    "Distinguish local sorted-prefix expansion from Selection Sort's globally settled prefix.",
    "Explain why strict greater-than (a[j] > key) makes Insertion Sort stable and O(n) best-case adaptive.",
  ],
  relatedAlgorithmIds: ["bubble-sort", "selection-sort"],
  roadmapNodeIds: ["sorting-basics"],
  practiceExerciseIds: [
    "insertion-sort-shift-predict",
    "insertion-sort-slot-find",
    "insertion-sort-shift-count",
    "insertion-sort-pass-predict",
    "insertion-sort-quiz",
  ],
  passiveReplayAwardsXp: false,
}
