export interface LinkedListMutationInvariantSpec {
  id: string
  title: string
  summary: string
  clause: string
}

export const LINKED_LIST_INSERTION_INVARIANTS: readonly LinkedListMutationInvariantSpec[] =
  [
    {
      id: "ll-ins-capacity",
      title: "128-node allocation capacity guard",
      summary: "Full 128-node lists fail before allocating a new node.",
      clause: "If size >= 128, reject allocation cleanly with committed list untouched.",
    },
    {
      id: "ll-ins-successor-preservation",
      title: "Connect successor before breaking predecessor",
      summary: "Never lose the remaining suffix during rewiring.",
      clause: "Always assign newNode.next = successor before writing predecessor.next = newNode.",
    },
    {
      id: "ll-ins-identity-preservation",
      title: "Stable existing NodeIds and addresses",
      summary: "Insertion introduces exactly 1 fresh NodeId without altering existing IDs.",
      clause: "finalSize = originalSize + 1; all prior NodeIds retain original identities and simulated addresses.",
    },
    {
      id: "ll-ins-boundary-circular",
      title: "Topology boundary & reciprocity preservation",
      summary: "Maintain null terminators or circular wrap links after splicing.",
      clause: "Linear: head.prev = null, tail.next = null. Circular: tail.next = head (and head.prev = tail when doubly).",
    },
  ]
