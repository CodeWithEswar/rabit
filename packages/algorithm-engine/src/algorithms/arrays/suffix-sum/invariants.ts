export interface SuffixInvariantSpec {
  id: string
  title: string
  statement: string
}

export const SUFFIX_SUM_INVARIANTS: readonly SuffixInvariantSpec[] = [
  {
    id: "padded-backward-induction",
    title: "Padded suffix backward induction invariant",
    statement:
      "Sentinel S[n] = 0 represents the empty suffix sum. Assuming S[i+1] = sum(A[i+1..n-1]), step S[i] = A[i] + S[i+1] establishes S[i] = sum(A[i..n-1]) down to i = 0.",
  },
  {
    id: "trailing-suffix-cancellation",
    title: "Trailing cancellation theorem",
    statement:
      "For 0 <= L <= R < n, subtracting S[R+1] from S[L] cancels A[R+1..n-1], leaving RangeSum(L, R) = S[L] - S[R+1] in O(1).",
  },
  {
    id: "bidirectional-boundary-identity",
    title: "Prefix-suffix boundary identity",
    statement:
      "For every split boundary 0 <= k <= n, padded exclusive prefix P[k] covers [0..k) and padded inclusive suffix S[k] covers [k..n), so P[k] + S[k] = TotalSum.",
  },
  {
    id: "equilibrium-pivot-exclusion",
    title: "Equilibrium pivot exclusion & running invariant",
    statement:
      "Before evaluating pivot index i, left equals sum(A[0..i-1]), so right = total - left - A[i] equals sum(A[i+1..n-1]); A[i] is excluded from both sides.",
  },
  {
    id: "product-multiplicative-identity",
    title: "Multiplicative identity & zero resilience",
    statement:
      "With multiplicative identity 1n, B[i] = (product of A[0..i-1]) * (product of A[i+1..n-1]) avoids division and remains exact when input contains one or multiple zeroes.",
  },
] as const
