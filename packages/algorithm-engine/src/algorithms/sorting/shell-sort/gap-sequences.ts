import type { GapSequenceStrategy } from "../../../structures/shell/shell-state"

export interface GapStrategyInfo {
  id: GapSequenceStrategy
  label: string
  shortLabel: string
  formula: string
  worstTime: string
  averageTime: string
  summary: string
}

export const CIURA_GAPS: readonly number[] = [
  1, 4, 10, 23, 57, 132, 301, 701,
]

export const GAP_STRATEGY_INFO: Readonly<
  Record<GapSequenceStrategy, GapStrategyInfo>
> = {
  shell: {
    id: "shell",
    label: "Shell — Halving",
    shortLabel: "Shell",
    formula: "h_0 = floor(n / 2), h_(k+1) = floor(h_k / 2)",
    worstTime: "Θ(n²)",
    averageTime: "Empirical sub-quadratic (~O(n^1.5) average on random)",
    summary:
      "Donald Shell's original binary halving schedule. Simple to compute; powers of 2 can keep odd/even subarrays decoupled until h = 1.",
  },
  knuth: {
    id: "knuth",
    label: "Knuth — 3h + 1",
    shortLabel: "Knuth",
    formula: "h = 1, 4, 13, 40, 121, ... via h_(next) = 3h + 1 (< n), reversed",
    worstTime: "O(n^(3/2))",
    averageTime: "~O(n^1.25)",
    summary:
      "Coprime-friendly recurrence avoiding common factor clustering across consecutive gap passes.",
  },
  hibbard: {
    id: "hibbard",
    label: "Hibbard — 2^k - 1",
    shortLabel: "Hibbard",
    formula: "h = 2^k - 1 (1, 3, 7, 15, 31, 63, 127 < n), reversed",
    worstTime: "O(n^(3/2))",
    averageTime: "~O(n^1.25)",
    summary:
      "Odd Mersenne gaps eliminate the even-halving parity trap while bounding worst-case work to O(n^(3/2)).",
  },
  ciura: {
    id: "ciura",
    label: "Ciura — Fixed empirical sequence",
    shortLabel: "Ciura",
    formula: "CIURA = [1, 4, 10, 23, 57, 132, 301, 701] (< n), reversed",
    worstTime: "Sequence-dependent (tight empirical average up to n = 128)",
    averageTime: "Empirically fastest practical comparisons (~O(n log² n)-like on small n)",
    summary:
      "Marcin Ciura's experimentally tuned sequence minimizing average comparisons on medium inputs without claiming universal optimality.",
  },
  custom: {
    id: "custom",
    label: "Custom — User-defined",
    shortLabel: "Custom",
    formula: "User-specified strictly decreasing positive integers < n ending in 1",
    worstTime: "Depends on chosen custom schedule",
    averageTime: "Depends on gap spacing and coprimality",
    summary:
      "Supply your own decreasing gap list (for example [1] to observe direct equivalence with standard Insertion Sort).",
  },
}

export function shellGaps(n: number): number[] {
  if (n <= 1) return []
  const gaps: number[] = []
  for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
    gaps.push(gap)
  }
  return gaps
}

export function knuthGaps(n: number): number[] {
  if (n <= 1) return []
  const gaps: number[] = []
  for (let h = 1; h < n; h = 3 * h + 1) {
    gaps.push(h)
  }
  return gaps.reverse()
}

export function hibbardGaps(n: number): number[] {
  if (n <= 1) return []
  const gaps: number[] = []
  for (let h = 1; h < n; h = 2 * h + 1) {
    gaps.push(h)
  }
  return gaps.reverse()
}

export function ciuraGaps(n: number): number[] {
  if (n <= 1) return []
  return CIURA_GAPS.filter((gap) => gap < n).reverse()
}

export function generateGapSequence(
  n: number,
  strategy: GapSequenceStrategy,
  customGaps?: readonly number[],
): number[] {
  if (n <= 1) return []
  switch (strategy) {
    case "shell":
      return shellGaps(n)
    case "knuth":
      return knuthGaps(n)
    case "hibbard":
      return hibbardGaps(n)
    case "ciura":
      return ciuraGaps(n)
    case "custom":
      return customGaps ? [...customGaps] : shellGaps(n)
    default:
      return shellGaps(n)
  }
}

export function normalizeGapStrategy(
  variant?: string | null,
): GapSequenceStrategy {
  switch (variant) {
    case "shell":
    case "knuth":
    case "hibbard":
    case "ciura":
    case "custom":
      return variant
    default:
      return "shell"
  }
}
