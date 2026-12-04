import type { ComplexityDefinition } from "../../../core/contracts"

export const ARRAY_ROTATION_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) no-op (n < 2 or k = 0) · Θ(n) juggling/reversal",
  averageTime: "Θ(n) reversal & juggling · Θ(C + n) aux buffer · Θ(nk) shift",
  worstTime: "Θ(n) reversal & juggling · Θ(n²) repeated shifting",
  auxiliarySpace: "Θ(1) reversal/juggling/shift · Θ(C) auxiliary output buffer",
  stable: false,
  inPlace: true,
  adaptive: true,
  recursive: false,
  strategy: "cyclic-reversal-juggling-rotation",
  comparisonModel: "non-comparison",
  assumptions: [
    "Distance normalization k = ((distance % n) + n) % n runs in O(1) after checking n > 0.",
    "Three-reversal executes floor(k/2) + floor((n-k)/2) + floor(n/2) swaps (n - 1 or n swaps total) and 2S reads/writes in Θ(n) time and Θ(1) extra space.",
    "Juggling computes g = gcd(n, d) via Euclid's algorithm in O(log min(n, d)) remainders, then touches each index once for n reads and n writes in Θ(n) time and Θ(1) space.",
    "Auxiliary-buffer rotation preserves the input array intact and writes n reflected elements into a new buffer B[C] in Θ(C + n) time and Θ(C) space.",
    "Repeated single-position shifting performs nk reads and nk writes across k passes, degrading to Θ(n²) when k ≈ n/2.",
  ],
  explanation:
    "Array rotation permutes elements cyclically by normalized offset d in [0..n-1]. Both three-reversal and GCD juggling execute in linear Θ(n) time and Θ(1) extra space: juggling minimizes total array writes to n (half as many writes per cycle step compared to 2S swaps), while three-reversal trades slightly more writes for linear sequential memory access.",
}

export interface RotationStrategyComparisonRow {
  strategy: string
  timeComplexity: string
  auxiliarySpace: string
  readsFormula: string
  writesFormula: string
  inPlace: boolean
  notes: string
}

export const ROTATION_STRATEGY_COMPARISON_ROWS: readonly RotationStrategyComparisonRow[] =
  [
    {
      strategy: "Repeated shifting",
      timeComplexity: "Θ(nk) · worst Θ(n²)",
      auxiliarySpace: "Θ(1)",
      readsFormula: "nk",
      writesFormula: "nk",
      inPlace: true,
      notes: "Educational baseline; quadratic write traffic when k scales with n.",
    },
    {
      strategy: "Auxiliary buffer",
      timeComplexity: "Θ(C + n)",
      auxiliarySpace: "Θ(C)",
      readsFormula: "n",
      writesFormula: "n (into B)",
      inPlace: false,
      notes: "Preserves original array A intact; writes rotated result into separate B[C].",
    },
    {
      strategy: "Three reversals",
      timeComplexity: "Θ(n)",
      auxiliarySpace: "Θ(1)",
      readsFormula: "2S (2n - 2 or 2n)",
      writesFormula: "2S (2n - 2 or 2n)",
      inPlace: true,
      notes: "Sequential cache-friendly swaps via XY -> R(X)Y -> R(X)R(Y) -> YX.",
    },
    {
      strategy: "Juggling (GCD cycles)",
      timeComplexity: "Θ(n)",
      auxiliarySpace: "Θ(1)",
      readsFormula: "n",
      writesFormula: "n",
      inPlace: true,
      notes: "Decomposes into gcd(n, d) closed cycles of length n/gcd(n, d); only n total writes.",
    },
  ] as const
