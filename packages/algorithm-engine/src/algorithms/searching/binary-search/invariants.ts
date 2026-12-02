import type { UniversalVisualizationState } from "../../../core/contracts"
import { computeBinarySearchMaxProbes } from "./complexity"
import type {
  BinarySearchImplementation,
  BinarySearchMode,
  BinarySearchResult,
} from "./search-modes"

export function binarySearchStandardRef(
  array: readonly number[],
  target: number,
): number {
  let low = 0
  let high = array.length - 1
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = array[mid]!
    if (value === target) return mid
    if (value < target) low = mid + 1
    else high = mid - 1
  }
  return -1
}

export function binarySearchRecursiveRef(
  array: readonly number[],
  target: number,
  low = 0,
  high = array.length - 1,
): number {
  if (low > high) return -1
  const mid = low + Math.floor((high - low) / 2)
  const value = array[mid]!
  if (value === target) return mid
  if (value < target) {
    return binarySearchRecursiveRef(array, target, mid + 1, high)
  }
  return binarySearchRecursiveRef(array, target, low, mid - 1)
}

export function binarySearchFirstRef(
  array: readonly number[],
  target: number,
): number {
  let low = 0
  let high = array.length - 1
  let result = -1
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = array[mid]!
    if (value === target) {
      result = mid
      high = mid - 1
    } else if (value < target) {
      low = mid + 1
    } else {
      high = mid - 1
    }
  }
  return result
}

export function binarySearchLastRef(
  array: readonly number[],
  target: number,
): number {
  let low = 0
  let high = array.length - 1
  let result = -1
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = array[mid]!
    if (value === target) {
      result = mid
      low = mid + 1
    } else if (value < target) {
      low = mid + 1
    } else {
      high = mid - 1
    }
  }
  return result
}

export function binarySearchAllRef(
  array: readonly number[],
  target: number,
): { firstIndex: number; lastIndex: number; indices: number[] } {
  const firstIndex = binarySearchFirstRef(array, target)
  if (firstIndex === -1) {
    return { firstIndex: -1, lastIndex: -1, indices: [] }
  }
  const lastIndex = binarySearchLastRef(array, target)
  const indices: number[] = []
  for (let i = firstIndex; i <= lastIndex; i++) {
    indices.push(i)
  }
  return { firstIndex, lastIndex, indices }
}

export function binarySearchLowerBoundRef(
  array: readonly number[],
  target: number,
): number {
  let low = 0
  let high = array.length
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (array[mid]! < target) low = mid + 1
    else high = mid
  }
  return low
}

export function binarySearchUpperBoundRef(
  array: readonly number[],
  target: number,
): number {
  let low = 0
  let high = array.length
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (array[mid]! <= target) low = mid + 1
    else high = mid
  }
  return low
}

export function binarySearchReference(
  array: readonly number[],
  target: number,
  mode: BinarySearchMode,
  implementation: BinarySearchImplementation = "iterative",
): BinarySearchResult {
  if (mode === "lower-bound") {
    return {
      mode: "lower-bound",
      insertionIndex: binarySearchLowerBoundRef(array, target),
    }
  }
  if (mode === "upper-bound") {
    return {
      mode: "upper-bound",
      insertionIndex: binarySearchUpperBoundRef(array, target),
    }
  }
  if (mode === "all") {
    const out = binarySearchAllRef(array, target)
    return {
      mode: "all",
      found: out.indices.length > 0,
      indices: out.indices,
      firstIndex: out.firstIndex,
      lastIndex: out.lastIndex,
    }
  }
  if (mode === "first") {
    const idx = binarySearchFirstRef(array, target)
    return { mode: "first", found: idx !== -1, index: idx }
  }
  if (mode === "last") {
    const idx = binarySearchLastRef(array, target)
    return { mode: "last", found: idx !== -1, index: idx }
  }
  const idx =
    implementation === "recursive"
      ? binarySearchRecursiveRef(array, target)
      : binarySearchStandardRef(array, target)
  return { mode: "standard", found: idx !== -1, index: idx }
}

export interface BinarySearchInvariantReport {
  ok: boolean
  violations: string[]
}

export function verifyBinarySearchInvariants(
  array: readonly number[],
  target: number,
  mode: BinarySearchMode,
  implementation: BinarySearchImplementation,
  states: readonly UniversalVisualizationState[],
): BinarySearchInvariantReport {
  const violations: string[] = []
  const expected = binarySearchReference(array, target, mode, implementation)
  const finalState = states[states.length - 1]
  const finalBs = finalState?.binarySearchState

  if (!finalBs) {
    return {
      ok: false,
      violations: ["Missing binarySearchState on final trace state."],
    }
  }

  // Input immutability
  const finalValues = finalState.items.map((item) => item.value)
  if (
    finalValues.length !== array.length ||
    finalValues.some((v, idx) => v !== array[idx])
  ) {
    violations.push("Binary Search mutated the array element sequence.")
  }

  // Matches trusted reference result
  if (JSON.stringify(finalBs.result) !== JSON.stringify(expected)) {
    violations.push(
      `Result mismatch: got ${JSON.stringify(finalBs.result)}, expected ${JSON.stringify(expected)}.`,
    )
  }

  // Probe upper bound check (excluding `all` which runs up to 2 boundary phases)
  const singleBound = computeBinarySearchMaxProbes(array.length)
  const maxAllowedProbes = mode === "all" ? singleBound * 2 : singleBound
  if (finalState.metrics.probes > maxAllowedProbes) {
    violations.push(
      `Exceeded probe bound ${maxAllowedProbes}: observed ${finalState.metrics.probes}.`,
    )
  }

  // Verify range size shrinks monotonically per history iteration inside the same phase
  let prevPhase: string | null = null
  let prevRemaining = Infinity
  for (const entry of finalBs.history) {
    if (entry.phase !== prevPhase) {
      prevPhase = entry.phase
      prevRemaining = Infinity
    }
    if (entry.remainingBefore >= prevRemaining) {
      violations.push(
        `Range did not strictly shrink at iteration ${entry.iteration}: ${entry.remainingBefore} >= ${prevRemaining}.`,
      )
    }
    prevRemaining = entry.remainingBefore

    // Verify half-open boundary invariants on lower-bound & upper-bound states
    if (mode === "lower-bound") {
      for (let i = 0; i < entry.low; i++) {
        if (!(array[i]! < target)) {
          violations.push(
            `Lower-bound invariant broken: array[${i}] = ${array[i]} is not < ${target}.`,
          )
        }
      }
      for (let i = entry.high; i < array.length; i++) {
        if (!(array[i]! >= target)) {
          violations.push(
            `Lower-bound invariant broken: array[${i}] = ${array[i]} is not >= ${target}.`,
          )
        }
      }
    } else if (mode === "upper-bound") {
      for (let i = 0; i < entry.low; i++) {
        if (!(array[i]! <= target)) {
          violations.push(
            `Upper-bound invariant broken: array[${i}] = ${array[i]} is not <= ${target}.`,
          )
        }
      }
      for (let i = entry.high; i < array.length; i++) {
        if (!(array[i]! > target)) {
          violations.push(
            `Upper-bound invariant broken: array[${i}] = ${array[i]} is not > ${target}.`,
          )
        }
      }
    }
  }

  return { ok: violations.length === 0, violations }
}
