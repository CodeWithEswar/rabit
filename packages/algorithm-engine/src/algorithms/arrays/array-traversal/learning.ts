import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface ArrayTraversalKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const ARRAY_TRAVERSAL_LEARNING = {
  summary:
    "Array Traversal sequentially visits scheduled array indices forward (0 -> n - 1) or reverse (n - 1 -> 0) by positive stride s without mutating input elements.",
  objectives: [
    "Trace zero-based forward, reverse, and strided traversal paths without out-of-bounds access",
    "Compute running accumulators (sum, count, min, max, average, count-matching) accurately including signed negatives and empty arrays",
    "Calculate simulated linear addresses Address(A[i]) = B + i * w while understanding abstraction differences in JavaScript",
    "Contrast read-only Array Traversal against early-exiting Linear Search and mutating Array Reversal",
  ],
  knowledgeChecks: [
    {
      id: "at-q1",
      prompt:
        "For array [12, 7, 25, 9, 18, 4] with direction = reverse and stride = 2, which indices and values are visited?",
      options: [
        "Indices [5, 3, 1] with values [4, 9, 7]",
        "Indices [4, 2, 0] with values [18, 25, 12]",
        "Indices [5, 4, 3, 2, 1, 0] with values [4, 18, 9, 25, 7, 12]",
        "Indices [0, 2, 4] with values [12, 25, 18]",
      ],
      correctIndex: 0,
      explanation:
        "Reverse traversal starts at n - 1 = 5 and decrements by stride 2: 5 -> 3 -> 1 -> -1 (terminates).",
    },
    {
      id: "at-q2",
      prompt:
        "Why must Minimum Traversal on [-8, -3, -12, -1, -6] NEVER initialize minimum to 0?",
      options: [
        "Every element is negative, so initializing to 0 would falsely report 0 instead of -12.",
        "Initializing to 0 causes array writes.",
        "Zero causes integer division overflow.",
        "Minimum requires sorting the array first.",
      ],
      correctIndex: 0,
      explanation:
        "Minimum and maximum must seed from the first visited element (and return null when zero elements are visited).",
    },
  ] satisfies ArrayTraversalKnowledgeQuestion[],
}

export const ARRAY_TRAVERSAL_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.array-traversal"],
  learningObjectives: [...ARRAY_TRAVERSAL_LEARNING.objectives],
  relatedAlgorithmIds: ["linear-search"],
  roadmapNodeIds: ["arrays-foundations"],
  practiceExerciseIds: [
    "array-traversal-reverse-stride",
    "array-traversal-signed-minimum",
    "array-traversal-count-matching",
  ],
  passiveReplayAwardsXp: false,
}
