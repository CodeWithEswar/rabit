import { validateGapSequence } from "./gap-validation"

export interface SortElement {
  id: string
  value: number
  originalIndex: number
}

export interface GapSortedVerificationResult {
  passed: boolean
  gap: number
  failingPair?: [number, number]
}

export function verifyGapSortedInvariant(
  elements: readonly { value: number }[],
  gap: number,
): GapSortedVerificationResult {
  if (gap <= 0 || elements.length <= gap) {
    return { passed: true, gap }
  }
  for (let i = gap; i < elements.length; i++) {
    const left = elements[i - gap]!
    const right = elements[i]!
    if (left.value > right.value) {
      return {
        passed: false,
        gap,
        failingPair: [i - gap, i],
      }
    }
  }
  return { passed: true, gap }
}

/**
 * Pure reference Shell Sort kernel using shift-based h-gapped insertion sort.
 * Copies the outer input so caller-owned data remains untouched while sorting in-place.
 */
export function shellSort(
  input: readonly SortElement[],
  gaps: readonly number[],
): SortElement[] {
  const validation = validateGapSequence(gaps, input.length)
  if (!validation.ok) {
    throw new Error(validation.error)
  }

  const array = input.slice()
  for (const gap of validation.gaps) {
    for (let i = gap; i < array.length; i++) {
      const key = array[i]!
      let j = i
      while (j >= gap && array[j - gap]!.value > key.value) {
        array[j] = array[j - gap]!
        j -= gap
      }
      array[j] = key
    }
  }
  return array
}
