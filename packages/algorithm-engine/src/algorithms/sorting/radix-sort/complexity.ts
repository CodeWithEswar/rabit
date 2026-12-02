import {
  computeRequiredPasses,
  type RadixBase,
} from "../../../structures/radix/radix-state"

export const RADIX_SORT_DEFAULT_INPUT = [
  170, 45, 75, 90, 802, 24, 2, 66,
] as const

export const RADIX_SORT_MIXED_DIGITS_INPUT = [
  4, 2089, 53, 910, 7, 1405, 88, 302,
] as const

export const RADIX_SORT_STABILITY_INPUT = [
  121, 21, 121, 11, 21, 111,
] as const

export const RADIX_SORT_POWER_INPUT = [
  1000, 1, 100, 10, 256, 16, 64, 4,
] as const

export const RADIX_SORT_ALL_ZEROS_INPUT = [0, 0, 0, 0] as const

export const RADIX_SORT_BINARY_INPUT = [42, 7, 19, 0, 63, 28, 11, 35] as const

export const RADIX_SORT_HEX_INPUT = [43981, 255, 4096, 2748, 15, 65261] as const

export interface RadixSortTheoreticalMetrics {
  n: number
  base: RadixBase
  maxValue: number
  passes: number
  maxScanComparisons: number
  digitExtractions: number
  frequencyIncrements: number
  countInitWrites: number
  prefixUpdates: number
  cursorDecrements: number
  outputWrites: number
  countBufferWrites: number
  bufferRoleExchanges: number
  auxiliaryStorageUnits: number
  theoreticalTimeUnits: number
}

export function computeTheoreticalRadixSortMetrics(
  n: number,
  maxValue: number,
  base: RadixBase,
): RadixSortTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  const safeMax = Math.max(0, Math.floor(maxValue))
  const d = safeN === 0 ? 0 : computeRequiredPasses(safeMax, base)
  const maxScanComparisons = Math.max(0, safeN - 1)
  if (safeN === 0 || d === 0) {
    return {
      n: safeN,
      base,
      maxValue: safeMax,
      passes: 0,
      maxScanComparisons,
      digitExtractions: 0,
      frequencyIncrements: 0,
      countInitWrites: 0,
      prefixUpdates: 0,
      cursorDecrements: 0,
      outputWrites: 0,
      countBufferWrites: 0,
      bufferRoleExchanges: 0,
      auxiliaryStorageUnits: 0,
      theoreticalTimeUnits: maxScanComparisons,
    }
  }

  return {
    n: safeN,
    base,
    maxValue: safeMax,
    passes: d,
    maxScanComparisons,
    digitExtractions: 2 * safeN * d,
    frequencyIncrements: safeN * d,
    countInitWrites: base * d,
    prefixUpdates: d * Math.max(0, base - 1),
    cursorDecrements: safeN * d,
    outputWrites: safeN * d,
    countBufferWrites: d * (2 * base + 2 * safeN - 1),
    bufferRoleExchanges: d,
    auxiliaryStorageUnits: 2 * safeN + base,
    theoreticalTimeUnits: maxScanComparisons + d * (safeN + base),
  }
}

export interface RadixComparisonMatrixRow {
  property: string
  radix: string
  counting: string
  merge: string
  quick: string
  heap: string
}

export const RADIX_VS_COMPARISON_ROWS: readonly RadixComparisonMatrixRow[] = [
  {
    property: "Strategy",
    radix: "Multi-pass LSD digits",
    counting: "Direct offset key count",
    merge: "Divide & conquer",
    quick: "Partitioning",
    heap: "Binary heap",
  },
  {
    property: "Best time",
    radix: "Theta(n + d(n + b))",
    counting: "Theta(n + k)",
    merge: "Theta(n log n)",
    quick: "Theta(n log n)",
    heap: "Theta(n log n)",
  },
  {
    property: "Average time",
    radix: "Theta(n + d(n + b))",
    counting: "Theta(n + k)",
    merge: "Theta(n log n)",
    quick: "Theta(n log n)",
    heap: "Theta(n log n)",
  },
  {
    property: "Worst time",
    radix: "Theta(n + d(n + b))",
    counting: "Theta(n + k)",
    merge: "Theta(n log n)",
    quick: "Theta(n^2)",
    heap: "Theta(n log n)",
  },
  {
    property: "Auxiliary space",
    radix: "Theta(n + b)",
    counting: "Theta(n + k)",
    merge: "Theta(n)",
    quick: "Theta(log n) - Theta(n)",
    heap: "O(1)",
  },
  {
    property: "Stable?",
    radix: "Yes (requires stable pass)",
    counting: "Yes",
    merge: "Yes",
    quick: "No (Lomuto/Hoare)",
    heap: "No",
  },
  {
    property: "Key advantage",
    radix: "Handles huge keys (e.g. 999,999) with O(b) buckets",
    counting: "Single pass when value range k is compact",
    merge: "Distribution-independent O(n log n) stability",
    quick: "Fast cache-friendly in-place average performance",
    heap: "Guaranteed O(n log n) with O(1) extra memory",
  },
] as const
