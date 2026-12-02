import type { TernarySearchMode } from "../../../structures/search/ternary-search-state"

export interface TernaryInvariantCheckInput {
  originalValues: readonly number[]
  currentValues: readonly number[]
  target: number
  mode: TernarySearchMode
  low: number
  high: number
  mid1: number
  mid2: number
  previousSpan?: number
  accessedIndices: readonly number[]
  eliminatedIndices: readonly number[]
  provisionalMatchIndex: number | null
}

/**
 * Runtime invariant assertions verified in tests and diagnostic validation
 * without mutating comparison/read metrics.
 */
export function assertTernarySearchInvariants(
  input: TernaryInvariantCheckInput,
): void {
  const {
    originalValues,
    currentValues,
    target,
    mode,
    low,
    high,
    mid1,
    mid2,
    previousSpan,
    accessedIndices,
    eliminatedIndices,
    provisionalMatchIndex,
  } = input

  if (currentValues.length !== originalValues.length) {
    throw new Error("Ternary Search mutated array length.")
  }
  for (let i = 0; i < originalValues.length; i += 1) {
    if (currentValues[i] !== originalValues[i]) {
      throw new Error(`Ternary Search mutated element at index ${i}.`)
    }
  }

  for (const idx of accessedIndices) {
    if (idx < 0 || idx >= originalValues.length) {
      throw new Error(`Ternary Search accessed out-of-bounds index ${idx}.`)
    }
  }

  if (low <= high) {
    if (!(low <= mid1 && mid1 <= mid2 && mid2 <= high)) {
      throw new Error(
        `Invalid midpoint ordering: low=${low}, mid1=${mid1}, mid2=${mid2}, high=${high}.`,
      )
    }
    const span = high - low + 1
    if (previousSpan !== undefined && span >= previousSpan) {
      throw new Error(
        `Ternary Search interval did not strictly shrink: ${previousSpan} -> ${span}.`,
      )
    }
  }

  if (provisionalMatchIndex !== null) {
    if (originalValues[provisionalMatchIndex] !== target) {
      throw new Error(
        `Provisional match ${provisionalMatchIndex} does not equal target ${target}.`,
      )
    }
  }

  if (mode === "first-occurrence") {
    const firstIdx = originalValues.indexOf(target)
    if (firstIdx !== -1 && eliminatedIndices.includes(firstIdx)) {
      const hasEarlierCandidateInside = low <= firstIdx && firstIdx <= high
      if (!hasEarlierCandidateInside && provisionalMatchIndex !== firstIdx) {
        throw new Error(
          `First-occurrence index ${firstIdx} was eliminated before confirmation.`,
        )
      }
    }
  }
}
