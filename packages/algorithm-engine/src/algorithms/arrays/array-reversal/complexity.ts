import type { ComplexityDefinition } from "../../../core/contracts"

export const ARRAY_REVERSAL_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(n) · ⌊m / 2⌋ swaps (O(1) for m <= 1)",
  averageTime: "Θ(n) · data-independent ⌊m / 2⌋ swaps",
  worstTime: "Θ(n) · ⌊n / 2⌋ swaps (n reads, n writes in-place)",
  auxiliarySpace: "Θ(1) iterative · Θ(n) recursive call stack · Θ(n) out-of-place",
  stable: false,
  inPlace: true,
  adaptive: false,
  recursive: false,
  strategy: "bidirectional-pointer-reversal",
  comparisonModel: "non-comparison",
  assumptions: [
    "In-place iterative reversal requires only pointers left, right, and one scalar temp slot: Θ(1) auxiliary space.",
    "For subrange [start..end] of length m = end - start + 1, both iterative and recursive strategies perform exactly ⌊m / 2⌋ swaps, 2⌊m / 2⌋ reads, 2⌊m / 2⌋ writes, and ⌊m / 2⌋ temp assignments.",
    "Recursive reversal makes ⌊m / 2⌋ + 1 active calls and reaches stack depth ⌊m / 2⌋ + 1 (Θ(m) auxiliary stack space).",
    "Out-of-place reversal allocates buffer B[C] and copies n elements using B[i] = A[start + end - i] inside [start..end] and B[i] = A[i] outside.",
  ],
  explanation:
    "Because bidirectional pointer movement shrinks the active distance (right - left) by 2 on every iteration, reversal always terminates in exactly ⌊m / 2⌋ steps regardless of element distribution (palindrome, duplicates, sorted, or random). Choosing iterative vs recursive vs out-of-place trades Θ(1) space against immutability of input storage.",
}

export interface ReversalStrategyComparisonRow {
  strategy: "Iterative Two Pointers" | "Recursive" | "Out-of-Place Copy"
  timeComplexity: string
  auxiliarySpace: string
  swapsFormula: string
  mutatesInput: boolean
  notes: string
}

export const REVERSAL_STRATEGY_COMPARISON_ROWS: readonly ReversalStrategyComparisonRow[] =
  [
    {
      strategy: "Iterative Two Pointers",
      timeComplexity: "Θ(n)",
      auxiliarySpace: "Θ(1)",
      swapsFormula: "⌊m / 2⌋",
      mutatesInput: true,
      notes: "Default in-place method; zero call-stack growth and reused by Array Rotation.",
    },
    {
      strategy: "Recursive",
      timeComplexity: "Θ(n)",
      auxiliarySpace: "Θ(n)",
      swapsFormula: "⌊m / 2⌋",
      mutatesInput: true,
      notes: "Peaks at ⌊m / 2⌋ + 1 stack frames; useful for recursion pedagogics, not large arrays.",
    },
    {
      strategy: "Out-of-Place Copy",
      timeComplexity: "Θ(n)",
      auxiliarySpace: "Θ(n)",
      swapsFormula: "0 swaps (n aux writes)",
      mutatesInput: false,
      notes: "Preserves original array A untouched in B[C]; ideal for functional immutability.",
    },
  ] as const
