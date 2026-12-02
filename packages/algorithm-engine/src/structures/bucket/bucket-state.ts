import type { ArrayItemState, InsertionHistoryEntry } from "../../core/contracts"

export const BUCKET_MIN_COUNT = 1
export const BUCKET_MAX_COUNT = 32
export const BUCKET_MIN_VALUE = -999_999
export const BUCKET_MAX_VALUE = 999_999
export const BUCKET_MAX_ARRAY_LENGTH = 128

export type BucketSortPhase =
  | "ready"
  | "scanning-range"
  | "partitioning-range"
  | "allocating-buckets"
  | "distributing"
  | "sorting-buckets"
  | "collecting"
  | "completed"

export type BucketStatus =
  | "empty"
  | "receiving"
  | "ready"
  | "sorting"
  | "sorted"
  | "collecting"
  | "collected"

export interface BucketBoundary {
  id: string
  index: number
  lowerBound: number
  upperBound: number
  emptyDomain: boolean
}

export interface BucketState {
  id: string
  index: number
  lowerBound: number
  upperBound: number
  emptyDomain: boolean
  elements: (ArrayItemState | null)[]
  initialDistributionOrder: ArrayItemState[]
  status: BucketStatus
  comparisons: number
  shifts: number
  insertions: number
  writes: number
  sortedPrefixLength: number
  passHistory: InsertionHistoryEntry[]
}

export interface NestedExecutionContext {
  parentExecutionId: string
  childExecutionId: string
  algorithmId: "insertion-sort"
  bucketIndex: number
  bucketId: string
}

export interface NestedSortState {
  context: NestedExecutionContext
  activeLocalPass: number
  totalLocalPasses: number
  localSortedPrefixLength: number
  heldKey: ArrayItemState | null
  holeIndex: number | null
  insertionIndex: number | null
  comparingIndices: [number, number] | null
  activeShiftIndices: [number, number] | null
  comparisons: number
  shifts: number
  insertions: number
  writes: number
  lastLocalSummary: string
}

export interface BucketDistributionAnalysis {
  totalElements: number
  bucketCount: number
  nonemptyBuckets: number
  emptyBuckets: number
  emptyDomainBuckets: number
  occupancies: number[]
  averageOccupancy: number
  maxOccupancy: number
  occupancyVariance: number
  sumSquares: number
  worstCaseLocalComparisonsBound: number
}

export interface BucketSortInvariantReport {
  valid: boolean
  phase: BucketSortPhase
  note: string
}

export interface BucketSortState {
  phase: BucketSortPhase
  configMode: "auto" | "manual"
  minValue: number | null
  maxValue: number | null
  rangeSize: number | null
  scannedRangeCount: number
  bucketCount: number
  input: ArrayItemState[]
  buckets: BucketState[]
  output: ArrayItemState[]
  activeInputIndex: number | null
  activeBucketIndex: number | null
  activeOutputIndex: number | null
  activeValue: number | null
  mappedBucketIndex: number | null
  mappingEquation: string | null
  collectionSummary: string | null
  distributedCount: number
  completedBuckets: number
  collectedCount: number
  nestedExecution: NestedSortState | null
  lastInvariant: BucketSortInvariantReport | null
}

/** Section 08 heuristic: clamp(1, 32, ceil(sqrt(n))). */
export function computeAutoBucketCount(n: number): number {
  if (n <= 0) return 1
  return Math.min(BUCKET_MAX_COUNT, Math.max(BUCKET_MIN_COUNT, Math.ceil(Math.sqrt(n))))
}

export function resolveBucketConfig(
  n: number,
  variant?: string,
  explicitBucketCount?: number,
): { mode: "auto" | "manual"; bucketCount: number } {
  if (
    explicitBucketCount !== undefined &&
    Number.isInteger(explicitBucketCount) &&
    explicitBucketCount >= BUCKET_MIN_COUNT &&
    explicitBucketCount <= BUCKET_MAX_COUNT
  ) {
    return { mode: "manual", bucketCount: explicitBucketCount }
  }
  const normalized = variant?.trim().toLowerCase() ?? "auto"
  if (!normalized || normalized === "auto" || normalized === "equal-width-integer") {
    return { mode: "auto", bucketCount: computeAutoBucketCount(n) }
  }
  const match = normalized.match(/^(?:buckets-|manual-)?(\d+)$/)
  if (match) {
    const parsed = Number(match[1])
    if (
      Number.isInteger(parsed) &&
      parsed >= BUCKET_MIN_COUNT &&
      parsed <= BUCKET_MAX_COUNT
    ) {
      return { mode: "manual", bucketCount: parsed }
    }
  }
  return { mode: "auto", bucketCount: computeAutoBucketCount(n) }
}

/** Section 10 canonical bucket mapping formula: floor(((value - min) * bucketCount) / range). */
export function getBucketIndex(
  value: number,
  min: number,
  range: number,
  bucketCount: number,
): number {
  if (!Number.isSafeInteger(value) || !Number.isSafeInteger(min) || range <= 0 || bucketCount < 1) {
    throw new Error(
      `Invalid bucket mapping inputs: value=${value}, min=${min}, range=${range}, bucketCount=${bucketCount}`,
    )
  }
  const offset = BigInt(value - min) * BigInt(bucketCount)
  const index = Number(offset / BigInt(range))
  if (!Number.isInteger(index) || index < 0 || index >= bucketCount) {
    throw new Error(
      `Computed bucket index ${index} out of bounds [0, ${bucketCount - 1}] for value=${value}, min=${min}, range=${range}`,
    )
  }
  return index
}

/** Section 11 exact non-overlapping inclusive boundaries with BigInt ceiling arithmetic. */
export function computeBucketBoundaries(
  min: number,
  range: number,
  bucketCount: number,
): BucketBoundary[] {
  const bMin = BigInt(min)
  const bRange = BigInt(Math.max(1, range))
  const bCount = BigInt(Math.max(1, bucketCount))

  const ceilDiv = (num: bigint, den: bigint): bigint =>
    (num + den - 1n) / den

  return Array.from({ length: bucketCount }, (_, i) => {
    const idx = BigInt(i)
    const lower = Number(bMin + ceilDiv(idx * bRange, bCount))
    const upper = Number(bMin + ceilDiv((idx + 1n) * bRange, bCount) - 1n)
    return {
      id: `B${i}`,
      index: i,
      lowerBound: lower,
      upperBound: upper,
      emptyDomain: lower > upper,
    }
  })
}

export function formatBucketBoundaryLabel(boundary: {
  lowerBound: number
  upperBound: number
  emptyDomain: boolean
}): string {
  if (boundary.emptyDomain) return "Empty domain"
  return `${boundary.lowerBound}..${boundary.upperBound}`
}

export function computeDistributionAnalysis(
  buckets: readonly BucketState[],
  totalElements: number,
): BucketDistributionAnalysis {
  const k = Math.max(1, buckets.length)
  const occupancies = buckets.map((b) => b.elements.length)
  const averageOccupancy = buckets.length > 0 ? totalElements / k : 0
  const maxOccupancy = occupancies.length > 0 ? Math.max(...occupancies) : 0
  const nonemptyBuckets = occupancies.filter((c) => c > 0).length
  const emptyBuckets = buckets.length - nonemptyBuckets
  const emptyDomainBuckets = buckets.filter((b) => b.emptyDomain).length
  let varianceSum = 0
  let sumSquares = 0
  let worstCaseLocalComparisonsBound = 0

  for (const ni of occupancies) {
    const diff = ni - averageOccupancy
    varianceSum += diff * diff
    sumSquares += ni * ni
    worstCaseLocalComparisonsBound += (ni * (ni - 1)) / 2
  }

  return {
    totalElements,
    bucketCount: buckets.length,
    nonemptyBuckets,
    emptyBuckets,
    emptyDomainBuckets,
    occupancies,
    averageOccupancy: Number(averageOccupancy.toFixed(2)),
    maxOccupancy,
    occupancyVariance: Number((varianceSum / k).toFixed(2)),
    sumSquares,
    worstCaseLocalComparisonsBound,
  }
}

export function verifyBucketDistributionInvariant(
  buckets: readonly BucketState[],
  expectedCount: number,
  phase: BucketSortPhase,
): BucketSortInvariantReport {
  const seen = new Set<string>()
  let count = 0
  for (const bucket of buckets) {
    for (const slot of bucket.elements) {
      if (!slot) continue
      count += 1
      if (seen.has(slot.id)) {
        return {
          valid: false,
          phase,
          note: `Duplicate element identity ${slot.id} distributed across buckets.`,
        }
      }
      seen.add(slot.id)
      if (bucket.emptyDomain || slot.value < bucket.lowerBound || slot.value > bucket.upperBound) {
        return {
          valid: false,
          phase,
          note: `Value ${slot.value} is outside ${bucket.id} domain [${bucket.lowerBound}..${bucket.upperBound}].`,
        }
      }
    }
  }
  const valid = count === expectedCount
  return {
    valid,
    phase,
    note: valid
      ? `Distribution invariant verified: ${count} unique element(s) assigned inside non-overlapping bucket ranges.`
      : `Distribution count mismatch: expected ${expectedCount}, found ${count}.`,
  }
}

export function verifyBucketCollectionInvariant(
  input: readonly ArrayItemState[],
  output: readonly ArrayItemState[],
): BucketSortInvariantReport {
  if (output.length !== input.length) {
    return {
      valid: false,
      phase: "completed",
      note: `Collected output length ${output.length} does not match input length ${input.length}.`,
    }
  }
  for (let i = 1; i < output.length; i++) {
    const prev = output[i - 1]!
    const curr = output[i]!
    if (curr.value < prev.value) {
      return {
        valid: false,
        phase: "completed",
        note: `Collection order violated at output[${i}]: ${prev.value} > ${curr.value}.`,
      }
    }
    if (curr.value === prev.value && curr.initialIndex < prev.initialIndex) {
      return {
        valid: false,
        phase: "completed",
        note: `Global stability violated for key ${curr.value} between #${prev.initialIndex} and #${curr.initialIndex}.`,
      }
    }
  }
  return {
    valid: true,
    phase: "completed",
    note: `Collection invariant verified: ${output.length} element(s) globally sorted with duplicate encounter stability preserved.`,
  }
}

export function createInitialBucketSortState(
  inputItems: readonly ArrayItemState[],
  variant?: string,
  explicitBucketCount?: number,
): BucketSortState {
  const { mode, bucketCount } = resolveBucketConfig(
    inputItems.length,
    variant,
    explicitBucketCount,
  )
  return {
    phase: inputItems.length === 0 ? "completed" : "ready",
    configMode: mode,
    minValue: null,
    maxValue: null,
    rangeSize: null,
    scannedRangeCount: 0,
    bucketCount,
    input: inputItems.map((item) => ({ ...item })),
    buckets: [],
    output: [],
    activeInputIndex: null,
    activeBucketIndex: null,
    activeOutputIndex: null,
    activeValue: null,
    mappedBucketIndex: null,
    mappingEquation: null,
    collectionSummary: null,
    distributedCount: 0,
    completedBuckets: 0,
    collectedCount: 0,
    nestedExecution: null,
    lastInvariant: null,
  }
}
