import type { AlgorithmLearningMetadata } from "../../../core/contracts"
import type { LinkedListKnowledgeCheckQuestion } from "../linked-list-traversal/learning"

export const LINKED_LIST_INSERTION_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.linked-list-insertion",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Allocate a detached node cleanly and wire newNode.next to successor before overwriting predecessor.next",
    "Explain why tail insertion is Θ(1) with maintained tail metadata vs Θ(n) without tail",
    "Contrast inserting before a known node reference on singly O(n) vs doubly Θ(1) lists",
    "Maintain circular boundary links and stable sorted insertion invariants",
  ],
  relatedAlgorithmIds: ["linked-list-traversal", "linked-list-deletion", "array-insertion"],
  roadmapNodeIds: ["csf-linked-list-insertion"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}

export const LINKED_LIST_INSERTION_KNOWLEDGE_CHECKS: readonly LinkedListKnowledgeCheckQuestion[] =
  [
    {
      id: "ll-ins-kc-order",
      prompt:
        "When inserting a new node between predecessor A and successor B in a singly linked list, why should newNode.next = B execute before A.next = newNode?",
      options: [
        "Because overwriting A.next first discards your only pointer to B unless saved in a temporary variable",
        "Because JavaScript forbids modifying A.next twice",
        "Because newNode cannot hold an integer value until A.next changes",
        "Because tail always moves whenever interior links change",
      ],
      correctIndex: 0,
      explanation:
        "If A.next is overwritten first without caching B, the suffix starting at B becomes unreachable in a singly linked list.",
    },
    {
      id: "ll-ins-kc-tail",
      prompt:
        "Why can appending a node to the end of a linked list run in Θ(1) time in Rabit's normalized state model?",
      options: [
        "Because linked lists compute the last slot using base + (n - 1) * 8",
        "Because the normalized structure explicitly maintains a tail reference",
        "Because singly nodes automatically store backward prev pointers",
        "Because memory allocation always happens at contiguous addresses",
      ],
      correctIndex: 1,
      explanation:
        "Maintained tail metadata lets tail insertion jump straight to tail in Θ(1); an implementation with only head must walk Θ(n) links.",
    },
    {
      id: "ll-ins-kc-before-known",
      prompt:
        "You already hold a reference to node X (neither head nor null). What is the time complexity of inserting before X?",
      options: [
        "Θ(1) in both singly and doubly linked lists",
        "O(n) in singly linked lists (must find predecessor from head) and Θ(1) in doubly linked lists via X.prev",
        "Θ(n) in both singly and doubly linked lists",
        "Impossible without copying node values",
      ],
      correctIndex: 1,
      explanation:
        "Doubly linked nodes store X.prev so predecessor A is known in Θ(1); singly nodes have only outgoing next pointers so discovering A takes O(n) hops from head.",
    },
  ]
