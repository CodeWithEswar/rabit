import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface ArrayReversalKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const ARRAY_REVERSAL_LEARNING = {
  summary:
    "Array Reversal reverses an entire contiguous array or inclusive subrange [start..end] via inward symmetric exchanges A[left] <-> A[right] in Θ(n) time, establishing the shared range-reversal kernel for Array Rotation.",
  objectives: [
    "Trace inward left and right pointers through condition checking, three-step temp swap, and pair finalization.",
    "Distinguish even-length pointer crossing (left > right) from odd-length meeting at the self-symmetric center element (left == right).",
    "Compare iterative Θ(1)-space reversal, recursive Θ(n)-stack reversal, and out-of-place Θ(n)-buffer reversal.",
    "Apply symmetric reflection source = start + end - i and prove the involution reverse(reverse(A)) = A.",
  ],
  knowledgeChecks: [
    {
      id: "ar-q1",
      prompt:
        "How many swaps and array writes does iterative two-pointer reversal perform on an array of 9 elements?",
      options: [
        "4 swaps and 8 array writes",
        "5 swaps and 10 array writes",
        "4 swaps and 12 array writes",
        "9 swaps and 9 array writes",
      ],
      correctIndex: 0,
      explanation:
        "Swaps = ⌊9 / 2⌋ = 4. The center index 4 meets itself (left == right) without swapping. Each swap executes 2 array writes (temp assignment is not an array write), giving 4 × 2 = 8 array writes.",
    },
    {
      id: "ar-q2",
      prompt:
        "If an array loop uses condition left <= right instead of left < right on an odd-length array, what happens at the center element?",
      options: [
        "It performs a redundant self-swap when left == right (extra reads and writes without changing values).",
        "It reverses the array twice and restores original order.",
        "It fails to reverse the outer two elements.",
        "It requires an extra Θ(n) output buffer.",
      ],
      correctIndex: 0,
      explanation:
        "When left == right, A[left] and A[right] refer to the same slot. Strict left < right prevents unnecessary self-reads and self-writes on the middle element.",
    },
    {
      id: "ar-q3",
      prompt:
        "When reversing only partial range [2..5] out of [10, 20, 30, 40, 50, 60, 70, 80], what is the reflection index for index 3?",
      options: ["4 (since 2 + 5 - 3 = 4)", "3", "5", "2"],
      correctIndex: 0,
      explanation:
        "For inclusive range [start..end], the symmetric partner of index i is start + end - i = 2 + 5 - 3 = 4. Indices outside [2..5] remain fixed.",
    },
  ] satisfies ArrayReversalKnowledgeQuestion[],
}

export const ARRAY_REVERSAL_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "algorithms/arrays",
    "algorithms/arrays/array-reversal",
  ],
  learningObjectives: [...ARRAY_REVERSAL_LEARNING.objectives],
  relatedAlgorithmIds: [
    "array-traversal",
    "array-insertion",
    "array-deletion",
  ],
  roadmapNodeIds: ["cs-foundations"],
  practiceExerciseIds: ARRAY_REVERSAL_LEARNING.knowledgeChecks.map((q) => q.id),
  passiveReplayAwardsXp: false,
}
