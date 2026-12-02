import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface CombSortPracticeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const COMB_SORT_PRACTICE_QUESTIONS: readonly CombSortPracticeQuestion[] = [
  {
    id: "comb-convergence-rule",
    prompt:
      "A pass at gap = 3 completes with swapped = false. Can Comb Sort terminate immediately?",
    options: [
      "Yes, zero swaps at any gap means the entire array is sorted",
      "No — nonadjacent comparisons only constrain pairs stride 3 apart; gap reduction must continue until a full gap = 1 pass finishes with zero swaps",
      "Yes, unless shrinkFactor >= 1.5",
      "No, it must reset gap = n",
    ],
    correctIndex: 1,
    explanation:
      "Pairs such as adjacent elements [3, 1] are never compared at gap = 3; convergence requires gap == 1 AND swapped == false.",
  },
  {
    id: "comb-non-adaptive",
    prompt:
      "Why is Comb Sort classified as non-adaptive even though it inspects a swapped flag?",
    options: [
      "Because it never performs swaps on reverse arrays",
      "Because even on already-sorted input, every planned gap reduction pass down to gap = 1 is mandatory, yielding Θ(n log n) comparisons rather than Θ(n)",
      "Because Comb Sort always swaps adjacent pairs twice",
      "Because shrinkFactor = 1.3 allocates an auxiliary array",
    ],
    correctIndex: 1,
    explanation:
      "The loop condition `while (gap > 1 || swapped)` ensures execution cannot stop while gap > 1, even when swapped stays false on sorted data.",
  },
  {
    id: "comb-instability-reason",
    prompt:
      "Why does Comb Sort produce [1, 2B, 2A] on [2A, 2B, 1] with shrink factor 1.3 despite strict '>' comparisons?",
    options: [
      "At gap = 2 it compares index 0 (2A) directly with index 2 (1), jumping 2A across the intermediate duplicate 2B at index 1",
      "At gap = 1 it swaps equal neighbors backwards",
      "Because floor(3 / 1.3) equals 1 on the first pass",
      "Because Comb Sort reverses ties on duplicate values",
    ],
    correctIndex: 0,
    explanation:
      "Nonadjacent exchange swaps el-0 (2A) and el-2 (1), leaving 2B before 2A.",
  },
  {
    id: "comb-shell-difference",
    prompt:
      "How does Comb Sort's inner loop at gap g differ fundamentally from Shell Sort's inner loop at gap g?",
    options: [
      "Comb Sort performs a single forward pair-exchange sweep (a[i] > a[i+g]), whereas Shell Sort runs full backward gapped insertion shifts inside each pass",
      "Shell Sort uses shrinkFactor = 1.3; Comb Sort only halves",
      "Comb Sort sorts subarrays stably while Shell Sort does not",
      "They execute identical swaps inside every gap",
    ],
    correctIndex: 0,
    explanation:
      "Comb Sort shrinks via exchange sweeps and converges at gap = 1; Shell Sort guarantees each gap pass fully h-sorts all remainder groups via insertion shifts.",
  },
] as const

export const COMB_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["sorting/fundamentals", "complexity/asymptotic-notation"],
  learningObjectives: [
    "comb-sort-gap-reduction",
    "comb-sort-gap1-convergence",
    "comb-sort-instability-vs-bubble",
  ],
  relatedAlgorithmIds: ["bubble-sort", "cocktail-shaker-sort", "shell-sort"],
  roadmapNodeIds: ["sorting-comb-sort", "sorting-comparison"],
  practiceExerciseIds: [
    "comb-next-gap-prediction",
    "comb-comparison-pair-prediction",
    "comb-pass-comparison-count",
    "comb-convergence-check",
    "comb-stability-counterexample",
  ],
  passiveReplayAwardsXp: false,
}
