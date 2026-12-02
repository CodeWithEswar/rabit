import { computeDistributionAnalysis } from "../../../structures/bucket/bucket-state"

export const BUCKET_SORT_DEFAULT_INPUT = [
  42, 12, 78, 35, 91, 24, 63, 17, 54, 8, 69, 31,
] as const

export const BUCKET_SORT_GUIDED_INPUT = [
  42, 12, 78, 35, 91, 24, 63, 17,
] as const

export const BUCKET_SORT_STABILITY_INPUT = [
  42, 12, 42, 35, 12, 42,
] as const

export const BUCKET_SORT_WORST_CASE_INPUT = [5, 4, 3, 2, 1] as const

export interface BucketSortTheoreticalMetrics {
  n: number
  bucketCount: number
  rangeComparisons: number
  bucketAllocations: number
  bucketMappings: number
  distributionWrites: number
  localInsertions: number
  outputWrites: number
  worstCaseLocalComparisons: number
  expectedUniformTimeUnits: number
  auxiliaryStorageUnits: number
  occupancyVariance: number
}

export function computeTheoreticalBucketSortMetrics(
  occupancies: readonly number[],
  bucketCount: number,
): BucketSortTheoreticalMetrics {
  const n = occupancies.reduce((sum, x) => sum + x, 0)
  const k = Math.max(1, bucketCount)
  if (n === 0) {
    return {
      n: 0,
      bucketCount: 0,
      rangeComparisons: 0,
      bucketAllocations: 0,
      bucketMappings: 0,
      distributionWrites: 0,
      localInsertions: 0,
      outputWrites: 0,
      worstCaseLocalComparisons: 0,
      expectedUniformTimeUnits: 0,
      auxiliaryStorageUnits: 0,
      occupancyVariance: 0,
    }
  }

  let localInsertions = 0
  let worstCaseLocalComparisons = 0
  let varianceSum = 0
  const avg = n / k
  for (const ni of occupancies) {
    localInsertions += Math.max(0, ni - 1)
    worstCaseLocalComparisons += (ni * (ni - 1)) / 2
    varianceSum += (ni - avg) * (ni - avg)
  }

  return {
    n,
    bucketCount: k,
    rangeComparisons: Math.max(0, 2 * (n - 1)),
    bucketAllocations: k,
    bucketMappings: n,
    distributionWrites: n,
    localInsertions,
    outputWrites: n,
    worstCaseLocalComparisons,
    expectedUniformTimeUnits: Number((n + k + (n * n) / k).toFixed(2)),
    auxiliaryStorageUnits: 2 * n + k,
    occupancyVariance: Number((varianceSum / k).toFixed(2)),
  }
}

export interface BucketComparisonMatrixRow {
  property: string
  bucket: string
  counting: string
  radix: string
  merge: string
  insertion: string
}

export const BUCKET_VS_COMPARISON_ROWS: readonly BucketComparisonMatrixRow[] = [
  {
    property: "Strategy",
    bucket: "Range distribution + local Insertion",
    counting: "Direct key counting",
    radix: "LSD digit distribution",
    merge: "Divide & conquer",
    insertion: "Sequential prefix shift",
  },
  {
    property: "Best time",
    bucket: "Theta(n + k)",
    counting: "Theta(n + r)",
    radix: "Theta(n + d(n + b))",
    merge: "Theta(n log n)",
    insertion: "Theta(n)",
  },
  {
    property: "Expected time",
    bucket: "Theta(n + k + n^2/k)",
    counting: "Theta(n + r)",
    radix: "Theta(n + d(n + b))",
    merge: "Theta(n log n)",
    insertion: "Theta(n^2)",
  },
  {
    property: "Worst-case time",
    bucket: "Theta(n^2 + k)",
    counting: "Theta(n + r)",
    radix: "Theta(n + d(n + b))",
    merge: "Theta(n log n)",
    insertion: "Theta(n^2)",
  },
  {
    property: "Auxiliary space",
    bucket: "Theta(n + k)",
    counting: "Theta(n + r)",
    radix: "Theta(n + b)",
    merge: "Theta(n)",
    insertion: "O(1)",
  },
  {
    property: "Stable variant",
    bucket: "Yes (stable local sorter)",
    counting: "Yes",
    radix: "Yes",
    merge: "Yes",
    insertion: "Yes",
  },
  {
    property: "Negative integers",
    bucket: "Yes (min..max offset)",
    counting: "Yes (offset value - min)",
    radix: "Non-negative in standard variant",
    merge: "Yes",
    insertion: "Yes",
  },
  {
    property: "Distribution sensitivity",
    bucket: "High (clustering increases local work)",
    counting: "Low (range-dependent only)",
    radix: "Low (digit-width dependent)",
    merge: "None",
    insertion: "Adaptive to inversions I",
  },
] as const

export { computeDistributionAnalysis }
