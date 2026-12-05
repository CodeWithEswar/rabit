import type { AlgorithmLearningMetadata } from "../../../core/contracts"
import type { LinkedListKnowledgeCheckQuestion } from "../linked-list-traversal/learning"

export const LINKED_LIST_DELETION_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.linked-list-deletion",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Explain why singly linked tail deletion takes Θ(n) even when tail metadata is maintained",
    "Detach selected nodes by identity in doubly Θ(1) vs singly O(n) lists without copying successor values",
    "Execute single-pass delete-all safely across consecutive matches, head/tail matches, and circular rings",
    "Distinguish simulated node release in C/C++ manual lifetime vs JS/Python/Java garbage collection",
  ],
  relatedAlgorithmIds: ["linked-list-traversal", "linked-list-insertion", "array-deletion"],
  roadmapNodeIds: ["csf-linked-list-deletion"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}

export const LINKED_LIST_DELETION_KNOWLEDGE_CHECKS: readonly LinkedListKnowledgeCheckQuestion[] =
  [
    {
      id: "ll-del-kc-tail-singly",
      prompt:
        "Even when a singly linked list stores both head and tail pointers, why is deleting the tail node still Θ(n)?",
      options: [
        "Because tail.prev does not exist in a singly node, so reaching tail's predecessor requires walking from head",
        "Because decrementing size takes Θ(n) iterations",
        "Because releasing one node triggers garbage collection on all n nodes",
        "Because head must also be moved during every tail deletion",
      ],
      correctIndex: 0,
      explanation:
        "To set the new tail's next pointer to null (or head if circular), you need tail's predecessor—requiring Θ(n - 1) forward hops in a singly linked list.",
    },
    {
      id: "ll-del-kc-copy-trick",
      prompt:
        "Why shouldn't the interview 'copy target.next.value into target and delete target.next' shortcut be used as canonical identity-based deletion?",
      options: [
        "It always causes a memory leak in C",
        "It silently corrupts node identity semantics (mutating target instead of removing it) and fails completely when target is the tail node",
        "It takes Θ(n²) time",
        "It reverses the order of surviving elements",
      ],
      correctIndex: 1,
      explanation:
        "Copying the next node's value keeps the target's address/ID while deleting its neighbor—breaking any external reference tracking node identities and failing on tail.",
    },
    {
      id: "ll-del-kc-unlinking-gc",
      prompt:
        "In JavaScript or Java, when head = removed.next unlinks a node, what happens immediately in runtime memory?",
      options: [
        "Physical memory at that exact address is synchronously returned to the OS kernel",
        "The object becomes eligible for garbage collection once unreachable, rather than necessarily reclaimed at that instant",
        "All remaining node addresses shift left by 16 bytes",
        "The value field turns into 0 automatically",
      ],
      correctIndex: 1,
      explanation:
        "Unlike C free() or C++ destructor reclamation, GC runtimes reclaim unreachable objects asynchronously during GC cycles.",
    },
  ]
