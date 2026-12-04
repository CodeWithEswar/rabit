import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface ArrayInsertionKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const ARRAY_INSERTION_LEARNING = {
  summary:
    "Array Insertion distinguishes logical length n from backing capacity C, shifts suffix [p..n-1] right-to-left into [p+1..n] to preserve uncopied elements, and performs geometric 2x allocation + relocation in dynamic-capacity mode when n == C.",
  objectives: [
    "Distinguish logical length n, allocated capacity C, occupied slots [0, n), and unused slots [n, C).",
    "Explain why right-to-left shifting (i from n down to p + 1) prevents overwriting uncopied values.",
    "Trace two-stage dynamic expansion (allocate C', copy n elements, commit buffer, then shift and insert).",
    "Compare Θ(1) spare-capacity end insertion, Θ(n + 1) arbitrary/beginning insertion, and Θ(1) amortized append analysis.",
  ],
  knowledgeChecks: [
    {
      id: "ai-q1",
      prompt:
        "For array [10, 20, 30, 40, 50] in capacity 8, how many right shifts and element writes occur when inserting 35 at index 2?",
      options: [
        "3 shifts (A[5]<-A[4], A[4]<-A[3], A[3]<-A[2]) and 4 writes total",
        "2 shifts and 3 writes total",
        "5 shifts and 6 writes total",
        "0 shifts and 1 write total",
      ],
      correctIndex: 0,
      explanation:
        "With n = 5 and p = 2, suffix length s = n - p = 3 elements shift rightward one slot, followed by 1 write at A[2], yielding 3 shifts, 3 reads, and 4 writes.",
    },
    {
      id: "ai-q2",
      prompt:
        "Why must elements shift from right to left (from n down to p + 1) instead of left to right?",
      options: [
        "Left-to-right copying overwrites A[p + 1] before its original value is saved rightward, duplicating A[p] across the suffix.",
        "JavaScript throws a TypeError on ascending for-loops.",
        "Right-to-left loops reduce asymptotic space complexity to O(log n).",
        "Reverse loops automatically sort duplicate keys.",
      ],
      correctIndex: 0,
      explanation:
        "Copying A[p+1] = A[p] first destroys A[p+1] before it can move to A[p+2]. Starting at unused slot A[n] guarantees each destination slot is either empty or already copied rightward.",
    },
    {
      id: "ai-q3",
      prompt:
        "When [10, 20, 30, 40] (length 4, capacity 4) dynamically doubles to capacity 8 and inserts 25 at index 2, how many relocation copies, shifts, and element writes occur?",
      options: [
        "4 relocation copies, 2 shifts, 6 reads, and 7 element writes",
        "8 relocation copies, 4 shifts, and 12 writes",
        "0 relocation copies and 2 shifts",
        "4 relocation copies, 3 shifts, and 7 reads",
      ],
      correctIndex: 0,
      explanation:
        "Dynamic expansion allocates 8 slots (empty initialization excluded from writes), copies all n = 4 original elements (4 reads + 4 writes), then shifts s = 4 - 2 = 2 elements (2 reads + 2 writes) + 1 insertion write = 7 writes total.",
    },
  ] satisfies ArrayInsertionKnowledgeQuestion[],
}

export const ARRAY_INSERTION_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.array-insertion"],
  learningObjectives: [...ARRAY_INSERTION_LEARNING.objectives],
  relatedAlgorithmIds: ["array-traversal"],
  roadmapNodeIds: ["arrays-foundations"],
  practiceExerciseIds: [
    "array-insertion-middle-shifts",
    "array-insertion-dynamic-doubling",
    "array-insertion-fixed-overflow",
  ],
  passiveReplayAwardsXp: false,
}
