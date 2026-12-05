import type { ComplexityDefinition } from "../../../core/contracts"

export const LINKED_LIST_INSERTION_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) (head, tail with tail metadata, or after known node)",
  averageTime: "Θ(1) boundary · O(n) indexed or sorted",
  worstTime: "O(n) (indexed, before-node singly, or value/sorted scan)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "pointer-allocation-and-reference-rewiring",
  comparisonModel: "non-comparison",
  assumptions: [
    "Head and tail metadata are maintained; without tail, tail insertion degrades to Θ(n) unless a circular doubly ring uses head.prev.",
    "Kernel auxiliary workspace is Θ(1); the single newly allocated node belongs to the output list storage.",
    "Inserting after a known node reference is Θ(1) on both singly and doubly lists; inserting before a known node is Θ(1) on doubly lists and O(n) on singly lists.",
    "Sorted insertion validates nondecreasing order upfront in Θ(n) without sorting the list, and inserts stably after existing equal values.",
  ],
  explanation:
    "Linked list insertion allocates 1 new node, initializes its value and pointer defaults, and updates predecessor/successor links and boundary references in place without shifting existing nodes.",
}
