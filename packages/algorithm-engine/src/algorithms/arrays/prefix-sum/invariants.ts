export interface PrefixInvariantSpec {
  id: string
  title: string
  statement: string
}

export const PREFIX_SUM_INVARIANTS: readonly PrefixInvariantSpec[] = [
  {
    id: "exclusive-induction",
    title: "Exclusive prefix recurrence invariant",
    statement:
      "At initialization P[0] = 0 (sum of 0 elements). After step i, P[i + 1] = P[i] + A[i] = sum(A[0..i]), preserving input A untouched.",
  },
  {
    id: "range-cancellation",
    title: "Interval cancellation theorem",
    statement:
      "For 0 <= L <= R < n, subtracting P[L] removes A[0..L-1] cleanly from P[R+1] = sum(A[0..R]), yielding S(L, R) = P[R+1] - P[L] in O(1).",
  },
  {
    id: "frequency-map-order",
    title: "Lookup-before-insert subarray invariant",
    statement:
      "Before inserting current running prefix into freq, freq[x] equals the count of earlier prefixes j < i matching x; querying freq[running - K] counts every valid nonempty subarray ending at i without counting empty intervals when K = 0.",
  },
  {
    id: "matrix-inclusion-exclusion",
    title: "2D padded inclusion-exclusion",
    statement:
      "Padded matrix P[(r+1)x(c+1)] has zero sentinel border row 0 and col 0. Rectangle sum (t, l)..(b, r) equals P[b+1][r+1] - P[t][r+1] - P[b+1][l] + P[t][l].",
  },
] as const
