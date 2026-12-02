import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface CountingSortPracticeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const COUNTING_SORT_PRACTICE_QUESTIONS: readonly CountingSortPracticeQuestion[] = [
  {
    id: "counting-offset-mapping",
    prompt: "With signed input minimum = -5 and current value = -2, what buffer index j stores its count?",
    options: ["0", "2", "3", "-3"],
    correctIndex: 2,
    explanation: "Offset mapping computes j = value - min = -2 - (-5) = 3, keeping buffer indices non-negative without altering input values.",
  },
  {
    id: "counting-reverse-traversal",
    prompt: "Why does Counting Sort iterate input[i] from n - 1 down to 0 during stable placement?",
    options: [
      "So larger elements go before smaller elements",
      "Because count[j] - 1 stores the rightmost remaining slot for key j, so the rightmost duplicate claims it first and earlier duplicates receive earlier slots",
      "Because left-to-right scanning cannot read negative values",
      "To avoid allocating an output array",
    ],
    correctIndex: 1,
    explanation: "Right-to-left traversal places later duplicates at the end of key j's reserved interval first, decrementing count[j] toward the start.",
  },
  {
    id: "counting-range-dependence",
    prompt: "Input [1, 1000000] has only n = 2 integers. Why is dense Counting Sort unsuitable here?",
    options: [
      "Counting Sort cannot compare only 2 elements",
      "Dense Counting Sort allocates k = max - min + 1 = 1,000,000 count slots even when distinct keys = 2, costing Theta(n + k)",
      "It requires recursion depth O(log k)",
      "1000000 is prime",
    ],
    correctIndex: 1,
    explanation: "Complexity scales with numeric range k = max - min + 1 rather than just distinct values; compact ranges keep Theta(n + k) linear in n.",
  },
  {
    id: "counting-stability-identity",
    prompt: "Sorting identity-tagged [2A, 1A, 2B, 1B, 2C] via canonical stable Counting Sort produces:",
    options: [
      "[1B, 1A, 2C, 2B, 2A]",
      "[1A, 1B, 2A, 2B, 2C]",
      "[2A, 2B, 2C, 1A, 1B]",
      "[1A, 2A, 1B, 2B, 2C]",
    ],
    correctIndex: 1,
    explanation: "Relative order of duplicates (1A before 1B; 2A, 2B, 2C) is preserved identically in the output buffer.",
  },
] as const

export const COUNTING_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["sorting/fundamentals", "complexity/asymptotic-notation"],
  learningObjectives: [
    "counting-sort-offset-mapping",
    "counting-sort-prefix-sums",
    "counting-sort-stable-placement",
  ],
  relatedAlgorithmIds: ["merge-sort", "heap-sort", "quick-sort"],
  roadmapNodeIds: ["sorting-counting-sort", "sorting-non-comparison"],
  practiceExerciseIds: [
    "counting-frequency-prediction",
    "counting-prefix-prediction",
    "counting-negative-offset",
    "counting-output-position",
    "counting-stability-check",
  ],
  passiveReplayAwardsXp: false,
}
