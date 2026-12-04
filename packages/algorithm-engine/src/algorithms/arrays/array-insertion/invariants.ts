export const ARRAY_INSERTION_INVARIANTS: readonly string[] = [
  "Before shifting iteration i (from n down to p + 1), slots [0, i) retain their original logical elements and slots (i, n] hold the already-shifted suffix.",
  "Every original element retains its deterministic logical element ID; copy-shifting never mutates or regenerates original IDs.",
  "Committed logical length increments strictly from n to n + 1 only after all shifts and the incoming value write succeed.",
  "In fixed-capacity mode when n == C (or when max capacity 256 prevents dynamic growth), zero shifts, zero reads, zero writes, and zero allocations occur.",
]
