export const INSERTION_SORT_GUIDED_INPUT = [5, 2, 4, 6, 1, 3] as const
export const INSERTION_SORT_NEARLY_SORTED_DEMO = [1, 2, 3, 5, 4, 6, 7, 8] as const
export const INSERTION_SORT_STABILITY_DEMO = [4, 2, 4, 2] as const

export interface InsertionSortTheoreticalMetrics {
  n: number
  passes: number
  bestComparisons: number
  worstComparisons: number
  bestShifts: number
  worstShifts: number
  insertions: number
  bestWrites: number
  worstWrites: number
  maxInversions: number
}

/**
 * Counts exact index inversions (p < q with values[p] > values[q]).
 * Canonical shift-based Insertion Sort performs one shift per initial inversion.
 */
export function computeInversionCount(values: readonly number[]): number {
  let inversions = 0
  for (let p = 0; p < values.length; p++) {
    for (let q = p + 1; q < values.length; q++) {
      if (values[p]! > values[q]!) {
        inversions += 1
      }
    }
  }
  return inversions
}

/**
 * Derives exact theoretical operation bounds for canonical shift-based Insertion Sort.
 */
export function computeTheoreticalInsertionSortMetrics(
  n: number,
): InsertionSortTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  if (safeN <= 1) {
    return {
      n: safeN,
      passes: 0,
      bestComparisons: 0,
      worstComparisons: 0,
      bestShifts: 0,
      worstShifts: 0,
      insertions: 0,
      bestWrites: 0,
      worstWrites: 0,
      maxInversions: 0,
    }
  }
  const passes = safeN - 1
  const maxPairs = (safeN * (safeN - 1)) / 2
  return {
    n: safeN,
    passes,
    bestComparisons: passes,
    worstComparisons: maxPairs,
    bestShifts: 0,
    worstShifts: maxPairs,
    insertions: passes,
    bestWrites: passes,
    worstWrites: maxPairs + passes,
    maxInversions: maxPairs,
  }
}

export interface SortingComparisonPropertyRow {
  property: string
  optimizedBubbleSort: string
  selectionSort: string
  insertionSort: string
}

export const INSERTION_SORT_PROPERTY_COMPARISON: readonly SortingComparisonPropertyRow[] =
  [
    {
      property: "Best time",
      optimizedBubbleSort: "O(n)",
      selectionSort: "O(n²)",
      insertionSort: "O(n)",
    },
    {
      property: "Average time",
      optimizedBubbleSort: "O(n²)",
      selectionSort: "O(n²)",
      insertionSort: "O(n²)",
    },
    {
      property: "Worst time",
      optimizedBubbleSort: "O(n²)",
      selectionSort: "O(n²)",
      insertionSort: "O(n²)",
    },
    {
      property: "Auxiliary space",
      optimizedBubbleSort: "O(1)",
      selectionSort: "O(1)",
      insertionSort: "O(1)",
    },
    {
      property: "Stable",
      optimizedBubbleSort: "Yes",
      selectionSort: "No",
      insertionSort: "Yes",
    },
    {
      property: "Adaptive",
      optimizedBubbleSort: "Yes",
      selectionSort: "No",
      insertionSort: "Yes",
    },
    {
      property: "Primary movement",
      optimizedBubbleSort: "Adjacent swap",
      selectionSort: "Long-distance swap",
      insertionSort: "Sequential shift",
    },
    {
      property: "Temporary key",
      optimizedBubbleSort: "No",
      selectionSort: "No",
      insertionSort: "Yes",
    },
    {
      property: "Sorted region",
      optimizedBubbleSort: "Suffix",
      selectionSort: "Prefix",
      insertionSort: "Prefix",
    },
    {
      property: "Processed elements settled",
      optimizedBubbleSort: "Yes",
      selectionSort: "Yes",
      insertionSort: "No (relative order only)",
    },
  ]
