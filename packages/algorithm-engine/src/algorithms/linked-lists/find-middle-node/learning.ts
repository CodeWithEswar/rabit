import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface FindMiddleKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const FIND_MIDDLE_NODE_INVARIANTS: readonly string[] = [
  "After t completed iterations of Fast & Slow, slow is at index t and fast is at index 2t (unless fast has reached null).",
  "Caching fast.next avoids redundant reference reads before checking first === null.",
  "For empty input, middle returns null with zero reference reads.",
  "Both Fast & Slow and Two-Pass strategies execute n + k next-reference reads for matching middle policy.",
]

export const FIND_MIDDLE_NODE_KNOWLEDGE_CHECKS: readonly FindMiddleKnowledgeQuestion[] =
  [
    {
      id: "mid-q1",
      prompt:
        "For an even-length linear linked list [10, 20, 30, 40, 50, 60], which node does the second-middle vs. first-middle policy return?",
      options: [
        "Second middle returns index 3 (40); first middle returns index 2 (30)",
        "Second middle returns index 2 (30); first middle returns index 3 (40)",
        "Both return index 3 (40)",
        "Both fail on even lengths",
      ],
      correctIndex: 0,
      explanation:
        "With zero-based indexing on n = 6 nodes, floor(n/2) = 3 (value 40) is the second middle, while (n/2) - 1 = 2 (value 30) is the first middle.",
    },
    {
      id: "mid-q2",
      prompt:
        "How do the total next-reference reads compare between cached Fast & Slow and Two-Pass counting for matching middle policy on an n-node linear list?",
      options: [
        "Fast & Slow always performs half as many reads",
        "They perform the exact same number of next-reference reads (n + targetIndex)",
        "Two-pass always performs n reads total",
        "Fast & Slow takes O(n log n) reads",
      ],
      correctIndex: 1,
      explanation:
        "Fast reads every link along the chain (n reads) while Slow reads up to the middle (k reads), totaling n + k — the exact same count as Pass 1 (n) plus Pass 2 (k).",
    },
  ]

export const FIND_MIDDLE_NODE_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.find-middle-node",
    "cs.algorithms.linked-lists.linked-list-traversal",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Advance slow by 1 link and fast by 2 cached links to identify middle in one pass",
    "Contrast first-middle ((n/2)-1) vs. second-middle (n/2) policies on even lengths",
    "Prove identical Θ(n + 1) next-reference read counts across Fast/Slow and Two-Pass strategies",
  ],
  relatedAlgorithmIds: ["linked-list-traversal", "cycle-detection", "two-pointers"],
  roadmapNodeIds: ["csf-find-middle-node"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}
