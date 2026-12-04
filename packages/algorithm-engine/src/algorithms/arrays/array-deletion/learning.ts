import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface ArrayDeletionKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const ARRAY_DELETION_LEARNING = {
  summary:
    "Array Deletion maintains n <= C across indexed left shifting (A[i] <- A[i + 1] from p to n - 2), sequential search + indexed removal for first occurrence, single-pass Θ(n) read/write stable compaction for all occurrences, trailing slot clearing, and optional quarter-full shrinking.",
  objectives: [
    "Trace indexed deletion left shifting (i from p up to n - 2), trailing EMPTY slot clearing, and logical length updates.",
    "Contrast left-to-right deletion shifting against buggy right-to-left copying and understand temporary duplicate element references.",
    "Trace two-pointer read/write stable compaction in Θ(n) time instead of quadratic Θ(n^2) repeated indexed deletion.",
    "Apply quarter-full shrinking (4n <= C -> max(1, n, floor(C / 2))) with dual-buffer relocation and resize hysteresis.",
  ],
  knowledgeChecks: [
    {
      id: "ad-q1",
      prompt:
        "Given [10, 20, 30, 40, 50] in capacity 8, how many left shifts and slot clears occur when deleting index 2 (value 30)?",
      options: [
        "2 shifts, 1 slot clear",
        "3 shifts, 1 slot clear",
        "2 shifts, 2 slot clears",
        "5 shifts, 0 slot clears",
      ],
      correctIndex: 0,
      explanation:
        "Only suffix elements [3] (40) and [4] (50) shift left into [2] and [3]: S = n - p - 1 = 5 - 2 - 1 = 2 shifts, followed by clearing A[4] = EMPTY (1 clear).",
    },
    {
      id: "ad-q2",
      prompt:
        "Why does stable all-occurrences deletion use read and write pointers instead of calling indexed deletion in a loop?",
      options: [
        "Repeated indexed deletion can perform Θ(n^2) total shifts, whereas read/write compaction finishes in Θ(n) single-pass linear time.",
        "Read/write compaction avoids tracking logical length.",
        "Repeated indexed deletion cannot preserve relative element order.",
        "Read/write compaction always shrinks capacity to n.",
      ],
      correctIndex: 0,
      explanation:
        "Repeatedly shifting left on matching prefixes moves remaining items up to O(n) times each (sum = n(n-1)/2 = Θ(n^2)). Compaction examines each slot once and moves each kept item at most once.",
    },
    {
      id: "ad-q3",
      prompt:
        "Under the quarter-full policy (C > 1 and 4n <= C), why do dynamic arrays wait until 25% occupancy before halving capacity?",
      options: [
        "To create resize hysteresis so alternating append/delete operations near half capacity do not trigger repeated O(n) reallocations.",
        "Because allocating half capacity is forbidden above 25% occupancy in TypeScript.",
        "So empty arrays keep zero capacity at all times.",
        "Because slot clears only execute when occupancy reaches 25%.",
      ],
      correctIndex: 0,
      explanation:
        "Since growth doubles capacity when full (putting occupancy at 50%), shrinking immediately at 50% lets a single delete then append re-trigger full reallocation every time. Waiting for 25% creates a safe hysteresis band.",
    },
  ] satisfies ArrayDeletionKnowledgeQuestion[],
}

export const ARRAY_DELETION_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.arrays.array-deletion"],
  learningObjectives: [...ARRAY_DELETION_LEARNING.objectives],
  relatedAlgorithmIds: ["array-traversal", "array-insertion", "linear-search"],
  roadmapNodeIds: ["arrays-foundations"],
  practiceExerciseIds: [
    "array-deletion-left-shifts",
    "array-deletion-stable-compaction",
    "array-deletion-quarter-full-shrink",
  ],
  passiveReplayAwardsXp: false,
}
