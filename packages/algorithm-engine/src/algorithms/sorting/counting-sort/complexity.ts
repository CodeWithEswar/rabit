export const COUNTING_SORT_DEFAULT_INPUT = [
  4, 2, 2, 8, 3, 3, 1, 5, 2, 7, 4, 6,
] as const

export const COUNTING_SORT_GUIDED_INPUT = [4, 2, 2, 8, 3, 3, 1] as const
export const COUNTING_SORT_NEGATIVE_INPUT = [-3, 2, -1, 0, -3] as const
export const COUNTING_SORT_STABILITY_INPUT = [2, 1, 2, 1, 2] as const
export const COUNTING_SORT_DUPLICATE_INPUT = [4, 4, 4, 4] as const
export const COUNTING_SORT_EXCESSIVE_RANGE_DEMO = [1, 1_000_000] as const

export interface CountingSortTheoreticalMetrics {
  n: number
  k: number
  rangeToInputRatio: number
  theoreticalTimeUnits: number
  theoreticalAuxiliarySlots: number
  rangeComparisons: number
  countBufferWritesEstimate: number
}

export function computeTheoreticalCountingSortMetrics(
  n: number,
  k: number,
): CountingSortTheoreticalMetrics {
  if (n <= 0) {
    return {
      n: 0,
      k: 0,
      rangeToInputRatio: 0,
      theoreticalTimeUnits: 0,
      theoreticalAuxiliarySlots: 0,
      rangeComparisons: 0,
      countBufferWritesEstimate: 0,
    }
  }
  const safeK = Math.max(1, k)
  return {
    n,
    k: safeK,
    rangeToInputRatio: Number((safeK / n).toFixed(2)),
    theoreticalTimeUnits: n + safeK,
    theoreticalAuxiliarySlots: n + safeK,
    rangeComparisons: Math.max(0, 2 * (n - 1)),
    countBufferWritesEstimate: safeK + n + Math.max(0, safeK - 1) + n,
  }
}

export interface CountingComparisonMatrixRow {
  property: string
  counting: string
  heap: string
  merge: string
  quick: string
}

export const COUNTING_VS_COMPARISON_ROWS: readonly CountingComparisonMatrixRow[] = [
  {
    property: "Strategy",
    counting: "Distribution",
    heap: "Heap",
    merge: "Divide and conquer",
    quick: "Partition",
  },
  {
    property: "Worst time",
    counting: "Θ(n + k)",
    heap: "Θ(n log n)",
    merge: "Θ(n log n)",
    quick: "O(n²)",
  },
  {
    property: "Auxiliary space",
    counting: "Θ(n + k)",
    heap: "Θ(1)",
    merge: "Θ(n)",
    quick: "O(n)*",
  },
  {
    property: "Stable",
    counting: "Yes",
    heap: "No",
    merge: "Yes",
    quick: "No",
  },
  {
    property: "In-place",
    counting: "No",
    heap: "Yes",
    merge: "No",
    quick: "Yes*",
  },
  {
    property: "Integer keys required",
    counting: "Yes",
    heap: "No",
    merge: "No",
    quick: "No",
  },
  {
    property: "Physical swaps",
    counting: "None (0)",
    heap: "Yes",
    merge: "Not required",
    quick: "Typically",
  },
  {
    property: "Range dependent",
    counting: "Yes (k = max − min + 1)",
    heap: "No",
    merge: "No",
    quick: "No",
  },
] as const
