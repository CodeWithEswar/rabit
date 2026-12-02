import type { HeapMode } from "../../../structures/heap/heap-state"

export const HEAP_SORT_DEFAULT_INPUT = [
  42, 17, 68, 9, 35, 81, 23, 5, 19, 54, 12, 73, 30, 8, 61,
] as const

export const HEAP_SORT_GUIDED_INPUT = [42, 17, 68, 9, 35, 81, 23] as const
export const HEAP_SORT_METRIC_FIXTURE_INPUT = [4, 10, 3, 5, 1] as const
export const HEAP_SORT_DUPLICATE_INPUT = [4, 4, 4, 4] as const
export const HEAP_SORT_STABILITY_INPUT = [2, 2, 1] as const

export interface HeapSortTheoreticalMetrics {
  n: number
  mode: HeapMode
  heapHeight: number | null
  internalNodeCount: number
  leafCount: number
  constructionLinearUpperBound: number
  bestCaseComparisonsEstimate: number
  averageComparisonsEstimate: number
  worstCaseComparisonsEstimate: number
  worstCaseSwapsEstimate: number
}

export function computeTheoreticalHeapSortMetrics(
  n: number,
  mode: HeapMode = "max",
): HeapSortTheoreticalMetrics {
  if (n <= 0) {
    return {
      n: 0,
      mode,
      heapHeight: null,
      internalNodeCount: 0,
      leafCount: 0,
      constructionLinearUpperBound: 0,
      bestCaseComparisonsEstimate: 0,
      averageComparisonsEstimate: 0,
      worstCaseComparisonsEstimate: 0,
      worstCaseSwapsEstimate: 0,
    }
  }
  const height = Math.floor(Math.log2(n))
  const internalNodeCount = Math.floor(n / 2)
  const leafCount = n - internalNodeCount
  const nLog2N = n * Math.log2(Math.max(2, n))

  return {
    n,
    mode,
    heapHeight: height,
    internalNodeCount,
    leafCount,
    constructionLinearUpperBound: Math.max(0, 2 * n),
    bestCaseComparisonsEstimate: Math.max(0, Math.round(n * 1.5)),
    averageComparisonsEstimate: Math.round(2 * nLog2N),
    worstCaseComparisonsEstimate: Math.round(2 * nLog2N + 2 * n),
    worstCaseSwapsEstimate: Math.round(nLog2N + n),
  }
}

export interface HeapComparisonRow {
  property: string
  heapSort: string
  quickSort: string
  mergeSort: string
}

export const HEAP_VS_QUICK_VS_MERGE_ROWS: readonly HeapComparisonRow[] = [
  {
    property: "Strategy",
    heapSort: "Heap-based",
    quickSort: "Divide and conquer",
    mergeSort: "Divide and conquer",
  },
  {
    property: "Main operation",
    heapSort: "Sift-down",
    quickSort: "Partition",
    mergeSort: "Merge",
  },
  {
    property: "Average time",
    heapSort: "Θ(n log n)",
    quickSort: "O(n log n)*",
    mergeSort: "Θ(n log n)",
  },
  {
    property: "Worst time",
    heapSort: "Θ(n log n)",
    quickSort: "O(n²)",
    mergeSort: "Θ(n log n)",
  },
  {
    property: "Best time",
    heapSort: "Θ(n) all-equal / Θ(n log n) distinct",
    quickSort: "O(n log n)*",
    mergeSort: "Θ(n log n)",
  },
  {
    property: "Typical auxiliary space",
    heapSort: "Θ(1)",
    quickSort: "O(log n)*",
    mergeSort: "Θ(n)",
  },
  {
    property: "Worst auxiliary space",
    heapSort: "Θ(1)",
    quickSort: "O(n)",
    mergeSort: "Θ(n)",
  },
  {
    property: "Stable",
    heapSort: "No",
    quickSort: "No",
    mergeSort: "Yes",
  },
  {
    property: "Recursive",
    heapSort: "No (iterative)",
    quickSort: "Yes",
    mergeSort: "Yes",
  },
  {
    property: "Additional array buffer",
    heapSort: "No",
    quickSort: "No",
    mergeSort: "Yes",
  },
  {
    property: "Tree representation",
    heapSort: "Complete binary tree",
    quickSort: "Partition tree",
    mergeSort: "Recursion tree",
  },
] as const
