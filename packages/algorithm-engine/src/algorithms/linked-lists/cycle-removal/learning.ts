import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface CycleRemovalKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const CYCLE_REMOVAL_INVARIANTS: readonly string[] = [
  "Only the cycle-closing edge (predecessor.next where predecessor.next === entry) is written to null.",
  "All original NodeId identities, values, simulated addresses, first-visit order, head, and size remain strictly preserved.",
  "Zero nodes are allocated and zero nodes are released during cycle removal.",
  "Cycle removal is Θ(μ + λ) time (not O(1)), because finding the closing predecessor requires traversal.",
]

export const CYCLE_REMOVAL_KNOWLEDGE_CHECKS: readonly CycleRemovalKnowledgeQuestion[] =
  [
    {
      id: "rem-q1",
      prompt:
        "After discovering cycle entry N3 in N1 → N2 → N3 → N4 → N5 → N3, which reference must be set to null to break the cycle without dropping nodes?",
      options: [
        "N5.next (the closing predecessor inside the cycle whose next targets N3)",
        "N2.next (the prefix predecessor before N3)",
        "N3.next (inside the cycle immediately after N3)",
        "N4.next (the first Floyd meeting node's next link)",
      ],
      correctIndex: 0,
      explanation:
        "Setting N2.next = null drops nodes N3..N5! Walking from entry N3 until predecessor.next === N3 identifies closing node N5, whose single write N5.next = null preserves all 5 nodes cleanly.",
    },
    {
      id: "rem-q2",
      prompt:
        "How many nodes are deleted or re-allocated when Cycle Removal linearizes a 5-node cyclic list (or 1-node self-loop)?",
      options: [
        "0 nodes allocated and 0 nodes released — only 1 next reference is written to null",
        "1 node deleted (the closing node)",
        "λ cycle nodes deleted and rebuilt",
        "All n nodes re-allocated linearly",
      ],
      correctIndex: 0,
      explanation:
        "Cycle Removal repairs pointer topology in-place: it performs 1 node next-reference write and 1 tail metadata update without deleting or reallocating any list node.",
    },
  ]

export const CYCLE_REMOVAL_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.cycle-removal",
    "cs.algorithms.linked-lists.cycle-detection",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Identify the cycle-closing predecessor inside a loop without discarding reachable nodes",
    "Repair cyclic singly topology in one reference write (predecessor.next = null) with 0 allocations/releases",
    "Verify preserved NodeId identities, first-visit order, head, tail, and linear post-condition",
  ],
  relatedAlgorithmIds: ["cycle-detection", "linked-list-deletion", "find-middle-node"],
  roadmapNodeIds: ["csf-cycle-removal"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}
