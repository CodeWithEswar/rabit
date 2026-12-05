import type { AlgorithmLearningMetadata } from "../../../core/contracts"
import type { LinkedListKnowledgeCheckQuestion } from "../linked-list-traversal/learning"

export const LINKED_LIST_REVERSAL_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: [
    "cs.algorithms.linked-lists.linked-list-reversal",
    "cs.algorithms.linked-lists.index",
  ],
  learningObjectives: [
    "Trace three-pointer iterative reversal (PREVIOUS, CURRENT, NEXT) without breaking the remaining suffix",
    "Trace recursive singly reversal unwinding and explain its Θ(n) call-stack space vs iterative Θ(1)",
    "Reverse doubly and circular linked lists while preserving reciprocal and wrap boundaries",
    "Reverse half-open sublists [start, end) cleanly and reconnect outer boundaries",
  ],
  relatedAlgorithmIds: ["linked-list-traversal", "linked-list-insertion", "array-reversal"],
  roadmapNodeIds: ["csf-linked-list-reversal"],
  practiceExerciseIds: [],
  passiveReplayAwardsXp: false,
}

export const LINKED_LIST_REVERSAL_KNOWLEDGE_CHECKS: readonly LinkedListKnowledgeCheckQuestion[] =
  [
    {
      id: "ll-rev-kc-save-next",
      prompt:
        "During iterative singly linked reversal, what fails immediately if you execute current.next = previous before saving current.next?",
      options: [
        "current advances twice as fast",
        "The pointer to the rest of the unreversed list is lost, making the remaining suffix unreachable",
        "A new node gets allocated automatically",
        "Nothing fails; previous still holds the suffix",
      ],
      correctIndex: 1,
      explanation:
        "Since each singly node has only one next field, overwriting it destroys the only reference into the unprocessed tail unless saved in NEXT first.",
    },
    {
      id: "ll-rev-kc-stack-space",
      prompt:
        "How do iterative and recursive singly linked list reversal compare in auxiliary space?",
      options: [
        "Both use Θ(1) auxiliary space",
        "Iterative uses Θ(1) scalar pointer space, whereas recursive uses Θ(n) call-stack space for activation frames",
        "Recursive uses Θ(1) space and iterative allocates an extra array",
        "Both allocate n replacement nodes",
      ],
      correctIndex: 1,
      explanation:
        "Each recursive call suspends node and saved successor on the call stack until the base case returns.",
    },
    {
      id: "ll-rev-kc-values-vs-links",
      prompt:
        "Why doesn't copying/reversing an array of node values count as canonical linked list reversal?",
      options: [
        "Because reversing pointers changes link structure while keeping every node's identity and address bound to its original element",
        "Because node values cannot be integers",
        "Because value copying is illegal on doubly linked lists",
        "Because linked list nodes cannot hold duplicate values",
      ],
      correctIndex: 0,
      explanation:
        "Canonical reversal flips node references in place (0 value swaps, 0 allocations), preserving original NodeIds and simulated addresses per value.",
    },
  ]
