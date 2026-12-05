import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface MergeKnowledgeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const MERGE_SORTED_INVARIANTS: readonly string[] = [
  "Both disjoint inputs A and B must already be sorted in nondecreasing order; merging never auto-sorts unsorted inputs.",
  "Stable tie-breaking uses a.value <= b.value so every equal-valued node from List A precedes List B nodes while preserving intra-list order.",
  "Each loop comparison finalizes one node and once either input becomes empty, the entire remaining suffix attaches in O(1) via one write.",
  "Iterative and recursive in-place strategies preserve every NodeId and simulated address with zero allocations; copy-based merging allocates fresh nodes and retains original inputs.",
]

export const MERGE_SORTED_KNOWLEDGE_CHECKS: readonly MergeKnowledgeQuestion[] = [
  {
    id: "mrg-q1",
    prompt:
      "Why does stable sorted merging compare (a.value <= b.value) rather than strictly (<)?",
    options: [
      "Choosing List A on equality ensures nodes from A always precede equal-valued nodes from B",
      "Because strict < causes an infinite loop on duplicate values",
      "Because b.value is undefined when values are equal",
      "To reduce comparison count by half",
    ],
    correctIndex: 0,
    explanation:
      "Using <= breaks equal ties deterministically in favor of List A, preserving both intra-list order and A-before-B cross-list stability.",
  },
  {
    id: "mrg-q2",
    prompt:
      "Once pointer a or b becomes null, why does attaching the non-empty remaining suffix require zero further comparisons?",
    options: [
      "Because each input list is already sorted and all values in the finalized prefix are <= every value in the remaining suffix",
      "Because the remaining suffix always contains only one node",
      "Because tail metadata automatically reorders unsorted suffix nodes",
      "Because nodes in B are always larger than nodes in A",
    ],
    correctIndex: 0,
    explanation:
      "Since all elements already placed in the merged prefix were <= the head of the non-empty suffix, and the suffix itself is sorted, direct pointer attachment finishes in Θ(1).",
  },
  {
    id: "mrg-q3",
    prompt:
      "Why must destructive in-place merge reject inputs where List A and List B share a common node identity?",
    options: [
      "Rewiring next pointers during merging could overwrite a shared suffix link still awaited by the other branch and corrupt reachability",
      "Because identical NodeIds cannot have integer values",
      "Because copy-based merge requires shared nodes",
      "Because sentinel-free loops require equal list lengths",
    ],
    correctIndex: 0,
    explanation:
      "Modifying .next references inside an overlapping shared suffix alters what the untouched pointer sees ahead, violating disjoint ownership.",
  },
]

export const MERGE_SORTED_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.merge-sorted-linked-lists",
    "cs.algorithms.linked-lists.intersection-of-linked-lists",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Rewire existing next links across two chains with 0 allocations and 0 releases",
    "Enforce A-first stability via a.value <= b.value tie breaking",
    "Contrast iterative Θ(1) workspace with recursive call-stack frames and copy-based provenance",
  ],
  relatedAlgorithmIds: [
    "merge-sort",
    "intersection-of-linked-lists",
    "linked-list-reversal",
  ],
  roadmapNodeIds: ["csf-merge-sorted-linked-lists"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}
