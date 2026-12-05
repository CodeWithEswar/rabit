import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface CycleDetectionKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const CYCLE_DETECTION_INVARIANTS: readonly string[] = [
  "Identity comparisons (slow === fast) must occur strictly AFTER moving pointers; initial head === head must never report a false cycle.",
  "Fast advances 2 references while slow advances 1, increasing relative distance by +1 per iteration.",
  "Once inside the cycle of length λ, collision occurs when t ≡ 0 (mod λ), at t = λ · max(1, ceil(μ / λ)).",
  "Resetting seeker = head while advancing meeting from the collision node intersects at the exact cycle entry after μ steps because μ + x ≡ 0 (mod λ).",
]

export const CYCLE_DETECTION_KNOWLEDGE_CHECKS: readonly CycleDetectionKnowledgeQuestion[] =
  [
    {
      id: "cyc-q1",
      prompt:
        "Why must Floyd's algorithm compare slow === fast AFTER advancing the pointers rather than before moving in iteration 0?",
      options: [
        "Both slow and fast initialize at head, so comparing before moving would falsely report every non-empty list as cyclic",
        "Because fast.next cannot be read before slow moves",
        "Because head.value must be hashed first",
        "To make slow reach tail before fast moves",
      ],
      correctIndex: 0,
      explanation:
        "At iteration 0 both pointers reference head. Advancing slow by 1 and fast by 2 creates relative motion first so equality only triggers after at least one cycle or non-trivial traversal.",
    },
    {
      id: "cyc-q2",
      prompt:
        "If N1 → N2 → N3 → N4 → N5 → N3 (μ = 2, λ = 3), why does Floyd's Phase 1 meet at N4 while the cycle entry is N3?",
      options: [
        "Phase 1 meets wherever fast catches slow inside the cycle (t = λ · max(1, ceil(μ/λ)) = 3), which is 1 step past N3",
        "Because Floyd skips index 2",
        "Because values 30 and 40 are unequal",
        "N4 is always the second node of every cycle",
      ],
      correctIndex: 0,
      explanation:
        "At t = 3, slow has moved 3 links from N1 to N4 (offset x = t - μ = 1 into the cycle). Resetting seeker = head and advancing both 1 step per iteration meets at N3 after μ = 2 steps.",
    },
    {
      id: "cyc-q3",
      prompt:
        "When comparing Floyd's algorithm vs. a Visited Map on duplicate values [7, 7, 7, 7], which statement holds?",
      options: [
        "Both must compare node identity (NodeId/reference), never node payload value 7",
        "Visited Map compares value 7 and exits at N2",
        "Floyd compares values when pointers are on adjacent nodes",
        "Neither algorithm supports duplicate node values",
      ],
      correctIndex: 0,
      explanation:
        "Cycle membership is topological: N1(7) and N2(7) are distinct objects at distinct addresses. Comparing values would falsely flag linear duplicate lists as cyclic.",
    },
  ]

export const CYCLE_DETECTION_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.cycle-detection",
    "cs.algorithms.linked-lists.find-middle-node",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Detect cycles using NodeId identity equality strictly after pointer movement",
    "Explain why t = λ * max(1, ceil(μ / λ)) governs first meeting inside a cycle",
    "Discover cycle entry and prefix μ by advancing seeker from head and meeting synchronously",
    "Contrast Θ(1)-space Floyd analysis against Θ(n + 1)-space Visited Map detection",
  ],
  relatedAlgorithmIds: ["find-middle-node", "cycle-removal", "two-pointers"],
  roadmapNodeIds: ["csf-cycle-detection"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}
