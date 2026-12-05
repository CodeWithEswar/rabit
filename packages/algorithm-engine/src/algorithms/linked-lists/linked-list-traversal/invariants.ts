export interface LinkedListInvariantStatement {
  id: string
  title: string
  summary: string
  clause: string
}

export const LINKED_LIST_TRAVERSAL_INVARIANTS: readonly LinkedListInvariantStatement[] =
  [
    {
      id: "linear-loop-invariant",
      title: "Linear traversal loop invariant",
      summary: "Exact prefix visitation and unmodified topology before iteration j.",
      clause:
        "Before iteration j: exactly j nodes have been visited along the chosen pointer direction, CURRENT references the (j+1)-th node or null, the aggregate matches exactly those j nodes, and every node link remains untouched.",
    },
    {
      id: "circular-termination-invariant",
      title: "Circular termination invariant",
      summary: "Single full cycle returning to start without null termination.",
      clause:
        "For nonempty circular topology starting at S (head for forward, tail for backward), do { visit(CURRENT); CURRENT = CURRENT.ref } while (CURRENT !== S) visits each of the n nodes once and stops cleanly after n reference reads.",
    },
    {
      id: "bounded-visit-invariant",
      title: "Bounded stop-before-next-read rule",
      summary: "Stops immediately after visit k without dereferencing outgoing pointer.",
      clause:
        "Checking visitedCount === k after visiting the current node and before reading next/prev avoids an unnecessary trailing reference read, producing v - 1 reference reads when the visit limit stops traversal.",
    },
    {
      id: "early-search-invariant",
      title: "First-occurrence early return",
      summary: "Returns NodeId and relative visitIndex on first matching value.",
      clause:
        "Upon matching target at zero-based visit position p, the kernel returns { nodeId, value, visitIndex: p } immediately after p + 1 visits and p reference reads.",
    },
  ]
