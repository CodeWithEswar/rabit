import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const JUMP_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.searching.jump-search"],
  learningObjectives: [
    "Partition a sorted random-access array into half-open blocks [start, end) of step size floor(sqrt(n)), handling partial final blocks safely.",
    "Derive why m = sqrt(n) minimizes the continuous probe cost bound f(m) = n/m + m, reducing worst-case probes from Theta(n) to Theta(sqrt(n)).",
    "Explain why testing array[end - 1] < target (strict inequality) and scanning candidate blocks left-to-right guarantees first-occurrence semantics on duplicates.",
  ],
  relatedAlgorithmIds: ["linear-search", "binary-search"],
  roadmapNodeIds: ["searching-foundations", "jump-search-blocks"],
  practiceExerciseIds: [
    "jump-search-cand-block",
    "jump-search-duplicate-strict-lt",
    "jump-search-optimal-step",
  ],
  passiveReplayAwardsXp: false,
}

export interface JumpSearchPracticeQuestion {
  id: string
  prompt: string
  choices: readonly string[]
  correctIndex: number
  explanation: string
}

export const JUMP_SEARCH_PRACTICE_QUESTIONS: readonly JumpSearchPracticeQuestion[] =
  [
    {
      id: "jump-cand-block",
      prompt:
        "For sorted array [1, 4, 7, 10, 13, 16, 19, 22, 25] with jump size 3 and target 17, which block does Jump Search scan?",
      choices: [
        "Block 0 — indices [0, 3)",
        "Block 1 — indices [3, 6)",
        "Block 2 — indices [6, 9)",
        "Scan the entire array sequentially",
      ],
      correctIndex: 2,
      explanation:
        "Block 0 endpoint a[2] = 7 < 17 (eliminate). Block 1 endpoint a[5] = 16 < 17 (eliminate). Block 2 endpoint a[8] = 25 >= 17, so candidate block 2 [6, 9) is selected for sequential scanning.",
    },
    {
      id: "jump-duplicate-strict-lt",
      prompt:
        "In [1, 2, 4, 4, 4, 4, 7, 9] with jump size 3 and target 4, why must the jump loop test array[end - 1] < target rather than <= target?",
      choices: [
        "Using <= would eliminate Block 0 even though index 2 already equals 4.",
        "Using <= runs faster on unsorted arrays.",
        "Using < ensures Binary Search runs inside each block.",
        "Both < and <= always return the first matching index.",
      ],
      correctIndex: 0,
      explanation:
        "Block 0 endpoint a[2] = 4 equals target 4. Because 4 <= 4 is true, a broken <= check would eliminate [0, 3) and skip the earliest occurrence at index 2.",
    },
    {
      id: "jump-optimal-step",
      prompt:
        "For n = 100 elements, what automatic jump size minimizes the continuous probe bound f(m) = n/m + m?",
      choices: ["m = 5", "m = 10", "m = 25", "m = 50"],
      correctIndex: 1,
      explanation:
        "Differentiating f(m) = n/m + m gives f'(m) = -n/m^2 + 1 = 0 -> m = sqrt(n) = sqrt(100) = 10.",
    },
  ]
