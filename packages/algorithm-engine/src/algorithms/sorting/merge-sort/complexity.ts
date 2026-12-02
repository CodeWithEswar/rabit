export const MERGE_SORT_GUIDED_INPUT = [38, 27, 43, 3, 9, 82, 10, 15] as const
export const MERGE_SORT_UNEVEN_INPUT = [7, 3, 9, 1, 5, 2, 8] as const
export const MERGE_SORT_STABILITY_INPUT = [4, 2, 4, 2] as const

export interface MergeSortTheoreticalMetrics {
  n: number
  treeHeight: number
  leafCalls: number
  internalNodes: number
  recursiveCalls: number
  completedMerges: number
  maxStackFrames: number
  peakAuxiliarySlots: number
  mainArrayWrites: number
  auxiliaryBufferWrites: number
  bestComparisons: number
  worstComparisons: number
}

function exactRecursiveCounts(n: number): {
  writes: number
  bestCmp: number
  worstCmp: number
} {
  if (n <= 1) return { writes: 0, bestCmp: 0, worstCmp: 0 }
  const left = Math.floor(n / 2)
  const right = n - left
  const l = exactRecursiveCounts(left)
  const r = exactRecursiveCounts(right)
  return {
    writes: l.writes + r.writes + n,
    bestCmp: l.bestCmp + r.bestCmp + Math.min(left, right),
    worstCmp: l.worstCmp + r.worstCmp + (n - 1),
  }
}

/**
 * Computes exact recursive call counts, merge writes, stack peak, auxiliary peak,
 * and comparison bounds for top-down half-open Merge Sort across any `n >= 0`.
 */
export function computeTheoreticalMergeSortMetrics(
  n: number,
): MergeSortTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  if (safeN === 0) {
    return {
      n: 0,
      treeHeight: 0,
      leafCalls: 1,
      internalNodes: 0,
      recursiveCalls: 1,
      completedMerges: 0,
      maxStackFrames: 1,
      peakAuxiliarySlots: 0,
      mainArrayWrites: 0,
      auxiliaryBufferWrites: 0,
      bestComparisons: 0,
      worstComparisons: 0,
    }
  }
  if (safeN === 1) {
    return {
      n: 1,
      treeHeight: 0,
      leafCalls: 1,
      internalNodes: 0,
      recursiveCalls: 1,
      completedMerges: 0,
      maxStackFrames: 1,
      peakAuxiliarySlots: 0,
      mainArrayWrites: 0,
      auxiliaryBufferWrites: 0,
      bestComparisons: 0,
      worstComparisons: 0,
    }
  }

  const height = Math.ceil(Math.log2(safeN))
  const exact = exactRecursiveCounts(safeN)
  const closedWorst = safeN * height - Math.pow(2, height) + 1

  return {
    n: safeN,
    treeHeight: height,
    leafCalls: safeN,
    internalNodes: safeN - 1,
    recursiveCalls: 2 * safeN - 1,
    completedMerges: safeN - 1,
    maxStackFrames: height + 1,
    peakAuxiliarySlots: safeN,
    mainArrayWrites: exact.writes,
    auxiliaryBufferWrites: exact.writes,
    bestComparisons: exact.bestCmp,
    worstComparisons: closedWorst,
  }
}

export interface FullSortingPropertyRow {
  property: string
  bubbleSortOpt: string
  selectionSort: string
  insertionSort: string
  mergeSort: string
}

export const MERGE_SORT_PROPERTY_COMPARISON: readonly FullSortingPropertyRow[] =
  [
    {
      property: "Best time",
      bubbleSortOpt: "O(n)",
      selectionSort: "O(n²)",
      insertionSort: "O(n)",
      mergeSort: "Θ(n log n)",
    },
    {
      property: "Average time",
      bubbleSortOpt: "O(n²)",
      selectionSort: "O(n²)",
      insertionSort: "O(n²)",
      mergeSort: "Θ(n log n)",
    },
    {
      property: "Worst time",
      bubbleSortOpt: "O(n²)",
      selectionSort: "O(n²)",
      insertionSort: "O(n²)",
      mergeSort: "Θ(n log n)",
    },
    {
      property: "Auxiliary space",
      bubbleSortOpt: "O(1)",
      selectionSort: "O(1)",
      insertionSort: "O(1)",
      mergeSort: "Θ(n)",
    },
    {
      property: "Stable",
      bubbleSortOpt: "Yes",
      selectionSort: "No",
      insertionSort: "Yes",
      mergeSort: "Yes",
    },
    {
      property: "In-place",
      bubbleSortOpt: "Yes",
      selectionSort: "Yes",
      insertionSort: "Yes",
      mergeSort: "No",
    },
    {
      property: "Recursive",
      bubbleSortOpt: "No",
      selectionSort: "No",
      insertionSort: "No",
      mergeSort: "Yes",
    },
    {
      property: "Adaptive",
      bubbleSortOpt: "Yes",
      selectionSort: "No",
      insertionSort: "Yes",
      mergeSort: "No",
    },
    {
      property: "Main operation",
      bubbleSortOpt: "Swap",
      selectionSort: "Select",
      insertionSort: "Shift",
      mergeSort: "Merge",
    },
  ]
