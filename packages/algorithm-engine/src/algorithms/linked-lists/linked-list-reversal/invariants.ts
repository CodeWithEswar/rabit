import type { LinkedListMutationInvariantSpec } from "../linked-list-insertion/invariants"

export const LINKED_LIST_REVERSAL_INVARIANTS: readonly LinkedListMutationInvariantSpec[] =
  [
    {
      id: "ll-rev-save-next",
      title: "Save successor before flipping reference",
      summary: "Overwriting current.next first breaks the path to the unprocessed suffix.",
      clause: "Always evaluate next = current.next before setting current.next = previous.",
    },
    {
      id: "ll-rev-prefix-suffix",
      title: "Iterative prefix/suffix partition invariant",
      summary: "Before step i, PREVIOUS heads reversed nodes and CURRENT heads unprocessed suffix.",
      clause: "Every original NodeId stays reachable across PREVIOUS ∪ CURRENT with 0 allocations and 0 releases.",
    },
    {
      id: "ll-rev-involution",
      title: "Double reversal restores exact original links",
      summary: "Reversing twice yields identical values, NodeIds, addresses, head, and tail.",
      clause: "reverse(reverse(list)) === list structurally and logically.",
    },
    {
      id: "ll-rev-sublist-halfopen",
      title: "Half-open interval [start, end)",
      summary: "Reverses exact k = end - start nodes and splices both boundary pointers.",
      clause: "0 <= start <= end <= n; k <= 1 is a clean no-op with 0 link rewrites.",
    },
  ]
