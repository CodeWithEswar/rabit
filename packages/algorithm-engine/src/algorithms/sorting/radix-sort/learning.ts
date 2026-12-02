import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface RadixSortPracticeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const RADIX_SORT_PRACTICE_QUESTIONS: readonly RadixSortPracticeQuestion[] = [
  {
    id: "radix-stability-requirement",
    prompt: "Why MUST each digit pass of LSD Radix Sort use a stable sorting subroutine such as Counting Sort?",
    options: [
      "So leading zeros are removed before sorting",
      "So ties on a higher digit column keep the sorted order established by earlier lower-significant digit passes",
      "Because unstable passes double the auxiliary memory usage",
      "Because Counting Sort skips elements equal to zero",
    ],
    correctIndex: 1,
    explanation:
      "When two keys share the same current digit (e.g., 124 and 114 both have hundreds digit 1), stability keeps 114 ahead of 124 as established during the tens pass.",
  },
  {
    id: "radix-classic-pass-2",
    prompt: "On [170, 45, 75, 90, 802, 24, 2, 66] in Base 10, why is 170 placed AFTER 66 after the tens pass?",
    options: [
      "Because 170 has 3 digits",
      "Because on the tens column (exp = 10), 170 has digit 7 whereas 66 has digit 6, and ties are broken only when tens digits match",
      "Because 170 is processed first during right-to-left placement",
      "Because 66 appeared later in the units pass",
    ],
    correctIndex: 1,
    explanation:
      "Pass 2 compares only the tens digit: floor(170/10)%10 = 7 vs floor(66/10)%10 = 6. Hundreds differences do not take effect until Pass 3.",
  },
  {
    id: "radix-counting-vs-radix",
    prompt: "For n = 8 numbers up to max = 999,999, why does Base-10 Radix Sort outperform dense Counting Sort?",
    options: [
      "Dense Counting Sort allocates 1,000,000 count slots whereas Base-10 Radix Sort uses 10 buckets across only 6 passes",
      "Radix Sort is in-place with O(1) memory",
      "Radix Sort avoids reading every element",
      "Counting Sort cannot sort integers above 255",
    ],
    correctIndex: 0,
    explanation:
      "Dense Counting Sort scales with value range k = 1,000,000, while Radix Sort trades range k for d = 6 passes over b = 10 buckets (O(n + b) extra space).",
  },
  {
    id: "radix-base-selection",
    prompt: "For max = 255, how many digit passes d does Base 2 vs Base 16 require?",
    options: [
      "Base 2 needs 2 passes; Base 16 needs 16 passes",
      "Base 2 needs 8 passes (2-slot buckets); Base 16 needs 2 passes (16-slot buckets)",
      "Both bases always require 3 passes",
      "Base 2 needs 4 passes; Base 16 needs 8 passes",
    ],
    correctIndex: 1,
    explanation:
      "255 in binary is 11111111 (8 bits -> 8 passes), whereas in hexadecimal 255 is FF (2 nibbles -> 2 passes, trading 16 buckets for 4x fewer passes).",
  },
] as const

export const RADIX_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["sorting/fundamentals", "complexity/asymptotic-notation"],
  learningObjectives: [
    "radix-sort-lsd-digit-extraction",
    "radix-sort-stable-counting-pass",
    "radix-sort-base-memory-tradeoff",
  ],
  relatedAlgorithmIds: ["counting-sort", "merge-sort", "quick-sort"],
  roadmapNodeIds: ["sorting-radix-sort", "sorting-non-comparison"],
  practiceExerciseIds: [
    "radix-extract-digit",
    "radix-predict-pass-1",
    "radix-predict-pass-2",
    "radix-stability-break-check",
    "radix-base-pass-count",
  ],
  passiveReplayAwardsXp: false,
}
