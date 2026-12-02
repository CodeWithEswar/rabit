export const QUICK_SORT_GUIDED_INPUT = [42, 17, 68, 9, 35, 81, 23, 56] as const
export const QUICK_SORT_CHALLENGE_INPUT = [8, 3, 7, 2, 5] as const
export const QUICK_SORT_DUPLICATE_INPUT = [4, 4, 4, 4] as const
export const QUICK_SORT_STABILITY_INPUT = [2, 2, 1] as const

export interface QuickSortTheoreticalMetrics {
  n: number
  bestComparisons: number
  expectedRandomComparisons: number
  worstComparisons: number
  mergeSortWorstComparisons: number
  balancedPartitions: number
  worstPartitions: number
  balancedStackDepth: number
  worstStackDepth: number
}

function harmonicNumber(n: number): number {
  let sum = 0
  for (let k = 1; k <= n; k++) {
    sum += 1 / k
  }
  return sum
}

/**
 * Computes theoretical partition comparison bounds (excluding pivot-selection
 * comparisons) and recursion stack depth bounds for Lomuto Quick Sort.
 */
export function computeTheoreticalQuickSortMetrics(
  n: number,
): QuickSortTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  if (safeN <= 1) {
    return {
      n: safeN,
      bestComparisons: 0,
      expectedRandomComparisons: 0,
      worstComparisons: 0,
      mergeSortWorstComparisons: 0,
      balancedPartitions: 0,
      worstPartitions: 0,
      balancedStackDepth: 1,
      worstStackDepth: 1,
    }
  }

  const bestCmp = Math.round(safeN * Math.log2(safeN) - safeN + 1)
  const expectedCmp = Math.round(
    2 * (safeN + 1) * harmonicNumber(safeN) - 4 * safeN,
  )
  const worstCmp = (safeN * (safeN - 1)) / 2
  const msHeight = Math.ceil(Math.log2(safeN))
  const mergeWorst = safeN * msHeight - Math.pow(2, msHeight) + 1

  return {
    n: safeN,
    bestComparisons: Math.max(0, bestCmp),
    expectedRandomComparisons: Math.max(0, expectedCmp),
    worstComparisons: worstCmp,
    mergeSortWorstComparisons: Math.max(0, mergeWorst),
    balancedPartitions: safeN - 1,
    worstPartitions: safeN - 1,
    balancedStackDepth: Math.floor(Math.log2(safeN)) + 1,
    worstStackDepth: safeN,
  }
}

export interface QuickVsMergeComparisonRow {
  property: string
  quickSort: string
  mergeSort: string
}

export const QUICK_VS_MERGE_COMPARISON_ROWS: readonly QuickVsMergeComparisonRow[] =
  [
    {
      property: "Strategy",
      quickSort: "Divide and conquer",
      mergeSort: "Divide and conquer",
    },
    {
      property: "Primary operation",
      quickSort: "Partition (Lomuto)",
      mergeSort: "Merge",
    },
    {
      property: "Best time",
      quickSort: "Θ(n log n)",
      mergeSort: "Θ(n log n)",
    },
    {
      property: "Average time",
      quickSort: "Θ(n log n)*",
      mergeSort: "Θ(n log n)",
    },
    {
      property: "Worst time",
      quickSort: "Θ(n²)",
      mergeSort: "Θ(n log n)",
    },
    {
      property: "Typical auxiliary space",
      quickSort: "O(log n)* stack",
      mergeSort: "Θ(n) buffers + O(log n) stack",
    },
    {
      property: "Worst auxiliary space",
      quickSort: "Θ(n) stack",
      mergeSort: "Θ(n) buffers",
    },
    {
      property: "Stable",
      quickSort: "No",
      mergeSort: "Yes",
    },
    {
      property: "In-place partition",
      quickSort: "Yes (O(1) buffer)",
      mergeSort: "No (O(n) buffers)",
    },
    {
      property: "Tree structure",
      quickSort: "Input-dependent",
      mergeSort: "Size-dependent",
    },
    {
      property: "Additional array buffers",
      quickSort: "No",
      mergeSort: "Yes",
    },
  ]
