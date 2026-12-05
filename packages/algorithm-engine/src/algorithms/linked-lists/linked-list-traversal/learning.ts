import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface LinkedListKnowledgeCheckQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const LINKED_LIST_TRAVERSAL_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.linked-list-traversal",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Trace pointer-driven forward, backward, circular, and bounded linked-list traversal without array indexing",
    "Verify topology invariants across singly, doubly, circular-singly, and circular-doubly structures",
    "Account exact node visits, value reads, next/prev reference reads, and pointer assignments",
    "Explain why O(1) auxiliary traversal space separates kernel workspace from existing O(n) node storage and trace history",
  ],
  relatedAlgorithmIds: ["array-traversal", "linear-search"],
  roadmapNodeIds: ["csf-linked-list-traversal"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}

export const LINKED_LIST_TRAVERSAL_KNOWLEDGE_CHECKS: readonly LinkedListKnowledgeCheckQuestion[] =
  [
    {
      id: "ll-kc-what-is-node",
      prompt: "What are the essential fields stored inside a singly linked list node?",
      options: [
        "Only a numeric array index and an integer value",
        "A data value and a reference (pointer) to the next node or null",
        "A contiguous offset formula B + i * w and length metadata",
        "Always both next and previous links plus a head pointer",
      ],
      correctIndex: 1,
      explanation:
        "A singly linked node combines payload data (value) with one outgoing link (next) pointing either to another node identity or null.",
    },
    {
      id: "ll-kc-head-reference",
      prompt: "What does the head pointer of a nonempty linked list reference?",
      options: [
        "The node stored at the smallest numeric memory address",
        "The logical entry node from which forward traversal begins",
        "Always the node with the smallest integer value",
        "The total number of allocated nodes",
      ],
      correctIndex: 1,
      explanation:
        "head points to the first logical node regardless of where that node resides in simulated or heap memory.",
    },
    {
      id: "ll-kc-null-meaning",
      prompt: "In a linear linked list, what does encountering current.next === null mean?",
      options: [
        "The node's value is 0",
        "The list contains an accidental cycle",
        "The current node is tail and no successor exists along this direction",
        "The node was deleted from memory",
      ],
      correctIndex: 2,
      explanation:
        "null is the explicit sentinel indicating no next (or no previous at head) node exists, terminating linear traversal.",
    },
    {
      id: "ll-kc-node-identity",
      prompt: "Why must a linked list node's identity be independent of its value and position?",
      options: [
        "So duplicate values represent distinct nodes and pointer rewiring/animation track each node reliably",
        "Because linked lists forbid duplicate integer values",
        "Because JavaScript converts object values into numeric indices automatically",
        "So nodes can be sorted in O(1) time without comparisons",
      ],
      correctIndex: 0,
      explanation:
        "Stable IDs allow nodes like N1(7), N3(7), N5(7) to remain distinguishable and keep references unambiguous even when values tie or nodes reorder.",
    },
    {
      id: "ll-kc-indexed-access",
      prompt: "Why is accessing the k-th node O(n) in a linked list compared to Θ(1) in a contiguous array?",
      options: [
        "Linked lists encrypt pointers on every read",
        "Nodes may be noncontiguous, so locating step k requires following k sequential references from head",
        "JavaScript stores linked list values inside strings",
        "Linked lists must sort values before every lookup",
      ],
      correctIndex: 1,
      explanation:
        "Without a fixed-width contiguous formula B + k * w, reaching offset k requires dereferencing head.next k times.",
    },
    {
      id: "ll-kc-backward-traversal",
      prompt: "Why cannot an unmodified singly linked list execute canonical Θ(n) backward traversal without extra links or storage?",
      options: [
        "Singly linked nodes lack a tail pointer and value field",
        "Each node stores only a next link; without prev links there is no O(1) step to a predecessor",
        "null terminators only work in reverse",
        "Circular references always loop backward automatically",
      ],
      correctIndex: 1,
      explanation:
        "Canonical backward traversal starts at tail and reads current.prev on each iteration; singly lists have no prev field.",
    },
    {
      id: "ll-kc-circular-termination",
      prompt: "Why must circular traversal test (current !== start) instead of (current !== null)?",
      options: [
        "Circular lists store null at head instead of tail",
        "Every valid circular node has a non-null outgoing pointer, so null-checking loops forever",
        "Circular traversal visits the starting node twice by design",
        "Circular lists only work with negative numbers",
      ],
      correctIndex: 1,
      explanation:
        "In a circular list tail.next points back to head (and head.prev to tail when doubly linked), so valid traversal never hits null and stops on returning to the starting node.",
    },
    {
      id: "ll-kc-reference-reads",
      prompt:
        "Under canonical bounded traversal on 5 nodes with visit limit k = 3, how many next-reference reads happen?",
      options: ["0", "2", "3", "5"],
      correctIndex: 1,
      explanation:
        "Visiting N1, N2, N3 follows N1.next -> N2 and N2.next -> N3, then detects visitedCount === 3 before reading N3.next, so v - 1 = 2 reference reads.",
    },
    {
      id: "ll-kc-empty-list",
      prompt: "For an empty list (head = null, tail = null, size = 0), how many value reads occur in traversal?",
      options: [
        "1 dummy read",
        "0 value reads and 0 reference reads (only pointer initialization CURRENT = null)",
        "4 padding reads",
        "n - 1 reads",
      ],
      correctIndex: 1,
      explanation:
        "When head is null, the loop condition fails immediately with 0 node visits, 0 value reads, and 0 reference reads.",
    },
    {
      id: "ll-kc-space-complexity",
      prompt: "Why is scalar traversal auxiliary space Θ(1) even though the linked list has n nodes?",
      options: [
        "Traversal allocates new arrays on every step",
        "Auxiliary workspace only holds a fixed set of pointers and scalar accumulators independent of the pre-existing n nodes",
        "Garbage collection deletes visited nodes immediately",
        "Node IDs are compressed into 1 byte",
      ],
      correctIndex: 1,
      explanation:
        "Pre-existing input storage (n nodes), validation sets (O(n)), and UI trace buffers are accounted separately from traversal's O(1) kernel workspace.",
    },
  ]
