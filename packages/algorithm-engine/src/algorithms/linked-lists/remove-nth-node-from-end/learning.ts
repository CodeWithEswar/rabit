import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface RemoveNthKnowledgeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const REMOVE_NTH_INVARIANTS: readonly string[] = [
  "One-based indexing from the end maps N = 1 to the tail (index L - 1) and N = L to head (index 0); valid N strictly satisfies 1 <= N <= L.",
  "Advancing fast by N references establishes the fixed gap (fastIndex - slowIndex = N); synchronized stepping preserves that gap down to the tail boundary.",
  "When fast reaches null after N initial steps (N = L), head itself is the target and must be detached without querying any predecessor.",
  "Canonical one-pass and two-pass strategies execute identical total next-reference reads (2L - N + 1 for N < L; L + 1 for N = L); one-pass avoids a separate counting sweep.",
]

export const REMOVE_NTH_KNOWLEDGE_CHECKS: readonly RemoveNthKnowledgeQuestion[] = [
  {
    id: "nth-q1",
    prompt:
      "After advancing fast by N steps from head while slow stays at head, what triggers head removal?",
    options: [
      "fast === null immediately after the N-step initial advance (meaning N === L)",
      "slow.next === fast",
      "fast.next === head",
      "slow.value === fast.value",
    ],
    correctIndex: 0,
    explanation:
      "After advancing N references from index 0, reaching null means the list length L equals N, so the N-th node from the end is index L - N = 0 (head).",
  },
  {
    id: "nth-q2",
    prompt:
      "Under the canonical sentinel-free kernels, how does one-pass next-reference read count compare to two-pass counting?",
    options: [
      "Both perform the exact same total next-reference reads (L + 1 if N = L, or 2L - N + 1 if N < L); one-pass avoids a separate counting sweep",
      "One-pass always reads half as many references as two-pass",
      "One-pass reads L references once regardless of N",
      "Two-pass performs fewer writes",
    ],
    correctIndex: 0,
    explanation:
      "One pass advances two pointers during one phase (reading both fast and slow links), yielding identical total reference reads while running in a single loop phase.",
  },
]

export const REMOVE_NTH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.remove-nth-node-from-end",
    "cs.algorithms.linked-lists.linked-list-deletion",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Establish and preserve the fixed pointer gap fastIndex - slowIndex = N",
    "Handle head (N = L), tail (N = 1), singleton (L = 1), and invalid N boundaries safely",
    "Compare one-pass fixed-gap reads against two-pass counting without false read-count claims",
  ],
  relatedAlgorithmIds: [
    "linked-list-deletion",
    "find-middle-node",
    "intersection-of-linked-lists",
  ],
  roadmapNodeIds: ["csf-remove-nth-node-from-end"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}
