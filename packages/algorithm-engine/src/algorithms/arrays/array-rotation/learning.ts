import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface ArrayRotationKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const ARRAY_ROTATION_LEARNING = {
  summary:
    "Array Rotation cyclically shifts elements left or right by any signed distance using modular normalization, three-reversal composition, GCD cycle decomposition (Juggling), auxiliary copying, or repeated single shifts.",
  objectives: [
    "Normalize negative and large signed distances into [0, n - 1] safely without modulo by zero.",
    "Distinguish source-to-destination and destination-to-source modular index mappings for left and right rotations.",
    "Apply the shared reverseRange kernel in three phases (0..k-1, k..n-1, 0..n-1 for left; reversed for right) and derive exact parity swap counts.",
    "Use Euclid's algorithm to decompose juggling into g = gcd(n, d) disjoint cycles of length n / g.",
  ],
  knowledgeChecks: [
    {
      id: "arot-q1",
      prompt:
        "Given [1, 2, 3, 4, 5] rotated left by distance -2, what are normalized distance k and the result?",
      options: [
        "k = 3, result [4, 5, 1, 2, 3]",
        "k = 2, result [3, 4, 5, 1, 2]",
        "k = 1, result [2, 3, 4, 5, 1]",
        "k = 0, result [1, 2, 3, 4, 5]",
      ],
      correctIndex: 0,
      explanation:
        "((-2 % 5) + 5) % 5 = 3. A negative left rotation by 2 equals a positive left rotation by 3 (or positive right rotation by 2), producing [4, 5, 1, 2, 3].",
    },
    {
      id: "arot-q2",
      prompt:
        "How many disjoint cycles and elements per cycle exist when juggling-rotating 12 elements left by 4?",
      options: [
        "4 cycles of length 3",
        "3 cycles of length 4",
        "1 cycle of length 12",
        "12 cycles of length 1",
      ],
      correctIndex: 0,
      explanation:
        "gcd(12, 4) = 4 disjoint cycles, each visiting n / g = 12 / 4 = 3 distinct indices before closing.",
    },
    {
      id: "arot-q3",
      prompt:
        "When executing three-reversal RIGHT rotation by k = 3 on [1, 2, 3, 4, 5, 6, 7, 8], which range order runs?",
      options: [
        "reverse(0, 7) -> reverse(0, 2) -> reverse(3, 7)",
        "reverse(0, 2) -> reverse(3, 7) -> reverse(0, 7)",
        "reverse(0, 4) -> reverse(5, 7) -> reverse(0, 7)",
        "reverse(0, 7) only",
      ],
      correctIndex: 0,
      explanation:
        "Splitting PQ with |Q| = k = 3 gives R(PQ) = R(Q)R(P), then reversing [0..2] gives Q R(P), and reversing [3..7] produces QP.",
    },
  ] satisfies ArrayRotationKnowledgeQuestion[],
}

export const ARRAY_ROTATION_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["algorithms/arrays", "algorithms/arrays/array-rotation"],
  learningObjectives: [...ARRAY_ROTATION_LEARNING.objectives],
  relatedAlgorithmIds: ["array-reversal", "array-traversal", "array-deletion"],
  roadmapNodeIds: ["cs-foundations"],
  practiceExerciseIds: ARRAY_ROTATION_LEARNING.knowledgeChecks.map((q) => q.id),
  passiveReplayAwardsXp: false,
}
