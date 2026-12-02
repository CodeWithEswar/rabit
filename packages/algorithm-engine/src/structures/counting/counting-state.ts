import type { ArrayItemState } from "../../core/contracts"

export type CountingSortPhase =
  | "ready"
  | "scanning-range"
  | "initializing-counts"
  | "counting-frequencies"
  | "calculating-prefix-sums"
  | "allocating-output"
  | "placing-elements"
  | "completed"

export type CountBufferSemanticMode =
  | "zeroed"
  | "frequencies"
  | "prefix-sums"
  | "placement-cursors"

export interface CountingKeyInterval {
  keyValue: number
  countIndex: number
  frequency: number
  cumulativeBefore: number
  cumulativeAfter: number
  /** Inclusive start slot in final output, or `null` if frequency === 0. */
  start: number | null
  /** Inclusive end slot in final output, or `null` if frequency === 0. */
  end: number | null
}

export interface CountingSortInvariantReport {
  valid: boolean
  phase: CountingSortPhase
  note: string
}

export interface CountingSortState {
  phase: CountingSortPhase
  input: ArrayItemState[]
  min: number | null
  max: number | null
  range: number
  counts: number[]
  countSemanticMode: CountBufferSemanticMode
  /** Visualization-only frequency snapshot retained after prefix sums mutate `counts`. */
  originalFrequencies: number[]
  /** Visualization-only completed prefix snapshot used to display output key intervals cleanly. */
  completedPrefixSnapshot: number[]
  keyIntervals: CountingKeyInterval[]
  output: (ArrayItemState | null)[]
  inputIndex: number | null
  countIndex: number | null
  outputIndex: number | null
  previousCount: number | null
  currentCount: number | null
  activePrefixRightIndex: number | null
  activePrefixLeftIndex: number | null
  lastTransferValue: number | null
  lastMappingNote: string | null
  lastPrefixEquation: string | null
  lastPlacementNote: string | null
  lastInvariant: CountingSortInvariantReport | null
  distinctCount: number
  scannedRangeCount: number
  processedInputCount: number
  processedPrefixCount: number
  placedElementCount: number
}

export const DEFAULT_COUNTING_MAX_RANGE = 256

export type CountingRangeValidationResult =
  | {
      ok: true
      min: number | null
      max: number | null
      range: number
      distinctCount: number
    }
  | {
      ok: false
      code: "UNSAFE_INTEGER" | "UNSUPPORTED_RANGE"
      message: string
      computedRange?: number
    }

/**
 * Validates integer safety and bounds numeric range `k = max - min + 1` BEFORE allocating
 * dense count buffers (reusable for Radix Sort fixed-base passes or bounded integer keys).
 */
export function validateCountingRange(
  values: readonly number[],
  maxRange: number = DEFAULT_COUNTING_MAX_RANGE,
): CountingRangeValidationResult {
  if (values.length === 0) {
    return { ok: true, min: null, max: null, range: 0, distinctCount: 0 }
  }
  for (let i = 0; i < values.length; i++) {
    if (!Number.isSafeInteger(values[i])) {
      return {
        ok: false,
        code: "UNSAFE_INTEGER",
        message: `Counting Sort requires safe integers; found invalid value at [${i}]: ${String(values[i])}.`,
      }
    }
  }
  let min = values[0]!
  let max = values[0]!
  const distinct = new Set<number>([min])
  for (let i = 1; i < values.length; i++) {
    const v = values[i]!
    distinct.add(v)
    if (v < min) min = v
    if (v > max) max = v
  }
  const range = max - min + 1
  if (!Number.isSafeInteger(range) || range <= 0 || range > maxRange) {
    return {
      ok: false,
      code: "UNSUPPORTED_RANGE",
      computedRange: range,
      message: `Unsupported counting range k = ${range} (min=${min}, max=${max}) exceeds max supported dense buffer size ${maxRange}. Dense allocation rejected.`,
    }
  }
  return {
    ok: true,
    min,
    max,
    range,
    distinctCount: distinct.size,
  }
}

/** Maps a signed integer key `value` to non-negative buffer slot `value - min`. */
export function mapValueToCountIndex(value: number, min: number): number {
  return value - min
}

/** Recovers the integer key represented by buffer index `countIndex`. */
export function mapCountIndexToValue(countIndex: number, min: number): number {
  return countIndex + min
}

/** Computes output slot intervals `[start, end]` from immutable prefix & frequency snapshots. */
export function deriveCountingKeyIntervals(
  prefixCounts: readonly number[],
  frequencies: readonly number[],
  min: number,
): CountingKeyInterval[] {
  return prefixCounts.map((cumAfter, idx) => {
    const freq = frequencies[idx] ?? 0
    const cumBefore = idx === 0 ? 0 : (prefixCounts[idx - 1] ?? 0)
    return {
      keyValue: mapCountIndexToValue(idx, min),
      countIndex: idx,
      frequency: freq,
      cumulativeBefore: cumBefore,
      cumulativeAfter: cumAfter,
      start: freq > 0 ? cumBefore : null,
      end: freq > 0 ? cumAfter - 1 : null,
    }
  })
}

export function verifyFrequencyInvariant(
  counts: readonly number[],
  expectedSum: number,
  phase: CountingSortPhase,
): CountingSortInvariantReport {
  let sum = 0
  for (const c of counts) {
    if (c < 0) {
      return {
        valid: false,
        phase,
        note: `Frequency buffer contains negative count ${c}.`,
      }
    }
    sum += c
  }
  const valid = sum === expectedSum
  return {
    valid,
    phase,
    note: valid
      ? `Frequency invariant verified: sum(count) = ${sum} matches ${expectedSum} scanned element(s).`
      : `Frequency sum mismatch: expected ${expectedSum}, got ${sum}.`,
  }
}

export function verifyPrefixInvariant(
  counts: readonly number[],
  expectedTotal: number,
  phase: CountingSortPhase,
): CountingSortInvariantReport {
  for (let j = 1; j < counts.length; j++) {
    if ((counts[j] ?? 0) < (counts[j - 1] ?? 0)) {
      return {
        valid: false,
        phase,
        note: `Prefix sum is not nondecreasing at [${j}].`,
      }
    }
  }
  const last = counts.length === 0 ? 0 : (counts[counts.length - 1] ?? 0)
  const valid = last === expectedTotal
  return {
    valid,
    phase,
    note: valid
      ? `Prefix invariant verified: counts are nondecreasing with final cumulative total ${last} = n.`
      : `Final prefix total ${last} does not equal n (${expectedTotal}).`,
  }
}

export function verifyStableOutputInvariant(
  input: readonly ArrayItemState[],
  output: readonly (ArrayItemState | null)[],
): CountingSortInvariantReport {
  if (output.some((slot) => slot === null) || output.length !== input.length) {
    return {
      valid: false,
      phase: "completed",
      note: "Output buffer contains unfilled slots.",
    }
  }
  for (let i = 1; i < output.length; i++) {
    if (output[i]!.value < output[i - 1]!.value) {
      return {
        valid: false,
        phase: "completed",
        note: `Output order violated at index ${i}.`,
      }
    }
    if (
      output[i]!.value === output[i - 1]!.value &&
      output[i]!.initialIndex < output[i - 1]!.initialIndex
    ) {
      return {
        valid: false,
        phase: "completed",
        note: `Stability violated for key ${output[i]!.value} between original indices #${output[i - 1]!.initialIndex} and #${output[i]!.initialIndex}.`,
      }
    }
  }
  return {
    valid: true,
    phase: "completed",
    note: `Output sorted ascending across ${output.length} slot(s) with duplicate relative order preserved.`,
  }
}

export function createInitialCountingSortState(
  inputItems: readonly ArrayItemState[],
): CountingSortState {
  return {
    phase: inputItems.length === 0 ? "completed" : "ready",
    input: inputItems.map((item) => ({ ...item })),
    min: null,
    max: null,
    range: 0,
    counts: [],
    countSemanticMode: "zeroed",
    originalFrequencies: [],
    completedPrefixSnapshot: [],
    keyIntervals: [],
    output: [],
    inputIndex: null,
    countIndex: null,
    outputIndex: null,
    previousCount: null,
    currentCount: null,
    activePrefixRightIndex: null,
    activePrefixLeftIndex: null,
    lastTransferValue: null,
    lastMappingNote: null,
    lastPrefixEquation: null,
    lastPlacementNote: null,
    lastInvariant: null,
    distinctCount: new Set(inputItems.map((x) => x.value)).size,
    scannedRangeCount: 0,
    processedInputCount: 0,
    processedPrefixCount: 0,
    placedElementCount: 0,
  }
}

/** Shared zero-initialization helper reused by Counting Sort and Radix Sort digit passes. */
export function initializeCountBuffer(size: number): number[] {
  return new Array<number>(Math.max(0, size)).fill(0)
}

/** Increment the bucket count at `bucketIndex` in place, returning previous & updated values. */
export function incrementCountBucket(
  counts: number[],
  bucketIndex: number,
): { previousCount: number; nextCount: number } {
  const previousCount = counts[bucketIndex] ?? 0
  const nextCount = previousCount + 1
  counts[bucketIndex] = nextCount
  return { previousCount, nextCount }
}

/** Accumulate prefix sum at `rightIndex` from `rightIndex - 1`. */
export function accumulatePrefixSlot(
  counts: number[],
  rightIndex: number,
): {
  leftIndex: number
  leftCount: number
  previousRightCount: number
  nextRightCount: number
} {
  const leftIndex = rightIndex - 1
  const leftCount = counts[leftIndex] ?? 0
  const previousRightCount = counts[rightIndex] ?? 0
  const nextRightCount = previousRightCount + leftCount
  counts[rightIndex] = nextRightCount
  return { leftIndex, leftCount, previousRightCount, nextRightCount }
}

/** Read target placement index `counts[bucketIndex] - 1` without mutating. */
export function calculatePlacementSlot(
  counts: readonly number[],
  bucketIndex: number,
): number {
  return (counts[bucketIndex] ?? 0) - 1
}

/** Decrement placement cursor at `bucketIndex` after placing one element. */
export function decrementPlacementCursor(
  counts: number[],
  bucketIndex: number,
): { previousCursor: number; nextCursor: number } {
  const previousCursor = counts[bucketIndex] ?? 0
  const nextCursor = Math.max(0, previousCursor - 1)
  counts[bucketIndex] = nextCursor
  return { previousCursor, nextCursor }
}
