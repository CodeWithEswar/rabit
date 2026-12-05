import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface IntersectionKnowledgeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const INTERSECTION_INVARIANTS: readonly string[] = [
  "Intersection compares NodeId object identity (a === b), never payload values (a.value === b.value).",
  "Because each singly linked node holds at most one outgoing next pointer, intersecting linear lists must share every downstream node through their common tail.",
  "Switching from List A's null terminator to headB and List B's null terminator to headA equalizes total path distance to p + q before the shared suffix.",
  "All three strategies (pointer switching, length alignment, and hash set) are strictly read-only and never mutate shared references.",
]

export const INTERSECTION_KNOWLEDGE_CHECKS: readonly IntersectionKnowledgeQuestion[] =
  [
    {
      id: "int-q1",
      prompt:
        "Why does pointer switching guarantee that pointer A and pointer B collide at the first shared node when p != q?",
      options: [
        "Each traverses p + s + q steps before reaching the shared suffix, equalizing unequal prefix offsets",
        "Because switching sorts both prefix lengths automatically",
        "Because null pointers advance by two steps",
        "Because the shared node always has the smallest payload value",
      ],
      correctIndex: 0,
      explanation:
        "After traversing A (length p+s) then B's prefix (q), pointer A travels p+s+q hops; pointer B travels B (q+s) then A's prefix (p) for exact same q+s+p hops, colliding at C1.",
    },
    {
      id: "int-q2",
      prompt:
        "On List A = [7, 7, 7(shared)] and List B = [7, 7, 7, 7(shared)], why doesn't A1(7) === B1(7) trigger intersection?",
      options: [
        "Intersection requires identical node reference/identity (A1 !== B1), regardless of equal scalar values",
        "Because 7 appears an odd number of times",
        "Because length alignment skips duplicate values",
        "Because pointer switching checks tail values first",
      ],
      correctIndex: 0,
      explanation:
        "Distinct nodes with equal payload values still reside at separate addresses with unique identities (A1 !== B1).",
    },
    {
      id: "int-q3",
      prompt:
        "Why can two linear singly linked lists NEVER intersect at node C1 and later diverge into two distinct suffixes?",
      options: [
        "Each node stores a single next field, so downstream path from C1 is uniquely determined",
        "Because validation removes extra edges automatically",
        "Because doubly links force backward convergence",
        "Because hash sets only store one branch",
      ],
      correctIndex: 0,
      explanation:
        "A singly linked node has one deterministic next reference, making the remainder of both lists from the first shared node identical.",
    },
  ]

export const INTERSECTION_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.intersection-of-linked-lists",
    "cs.algorithms.linked-lists.cycle-detection",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Distinguish reference identity comparison (NodeId === NodeId) from scalar value equality",
    "Prove distance equalization p + s + q = q + s + p under null-to-head pointer switching",
    "Compare Θ(1)-space alignment strategies against O(m) identity hash sets cleanly",
  ],
  relatedAlgorithmIds: [
    "cycle-detection",
    "merge-sorted-linked-lists",
    "remove-nth-node-from-end",
  ],
  roadmapNodeIds: ["csf-intersection-of-linked-lists"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}
