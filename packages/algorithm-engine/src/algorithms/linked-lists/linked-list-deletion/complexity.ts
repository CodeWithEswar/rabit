import type { ComplexityDefinition } from "../../../core/contracts"

export const LINKED_LIST_DELETION_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) (head, doubly tail/known-node, or empty no-op)",
  averageTime: "Θ(1) boundary · O(n) indexed/first · Θ(n) delete-all",
  worstTime: "Θ(n + 1)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "pointer-detachment-and-neighbor-reconnection",
  comparisonModel: "non-comparison",
  assumptions: [
    "Maintaining tail metadata speeds tail insertion to Θ(1) but does NOT speed singly linked tail deletion because finding tail's predecessor still walks Θ(n) nodes.",
    "Doubly linked lists expose node.prev so deleting tail or a known node runs in Θ(1).",
    "Auxiliary workspace for pointer rewiring is Θ(1); the returned removedNodes array uses Θ(m) output storage for m detached nodes.",
    "Simulated release moves detached nodes into release history; managed languages (JS, Python, Java) rely on reference drops + GC rather than immediate physical free.",
  ],
  explanation:
    "Linked list deletion detaches matching nodes by saving successors first, updating predecessor.next (and successor.prev if doubly) and boundary pointers, then releasing detached identities cleanly.",
}
