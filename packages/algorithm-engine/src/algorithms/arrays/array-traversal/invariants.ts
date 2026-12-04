export const ARRAY_TRAVERSAL_INVARIANTS = [
  {
    id: "valid-schedule",
    title: "Valid Index Schedule",
    statement:
      "Every visited index i satisfies 0 <= i < n. Forward stride s visits 0, s, 2s, ...; reverse stride s visits n - 1, n - 1 - s, .... No scheduled index is ever visited more than once.",
  },
  {
    id: "immutable-input",
    title: "Read-Only Non-Mutation",
    statement:
      "Neither forward nor reverse traversal modifies any element slot or array length. Array writes strictly remain 0 across every operation.",
  },
  {
    id: "accumulator-soundness",
    title: "Prefix Accumulator Correctness",
    statement:
      "After processing j scheduled elements, sum equals the sum of those j visited values; count equals j; min/max equal the earliest extreme among those j values; count-matching equals the count of visited elements equal to target.",
  },
  {
    id: "strict-positive-termination",
    title: "Strict Positive Stride Termination",
    statement:
      "Because stride s >= 1 strictly increases i in forward mode (terminating when i >= n) and strictly decreases i in reverse mode (terminating when i < 0), every finite array terminates cleanly.",
  },
] as const
