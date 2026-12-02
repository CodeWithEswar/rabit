export interface CombSortElement {
  id: string
  value: number
  originalIndex: number
}

/**
 * Pure reference conventional Comb Sort kernel operating in-place on a copy
 * of caller-owned input using shrinkFactor (default 1.3).
 */
export function combSort(
  input: readonly CombSortElement[],
  shrinkFactor = 1.3,
): CombSortElement[] {
  if (!Number.isFinite(shrinkFactor) || shrinkFactor <= 1) {
    throw new Error("Invalid shrink factor")
  }

  const a = input.slice()
  if (a.length < 2) {
    return a
  }

  let gap = a.length
  let swapped = true

  while (gap > 1 || swapped) {
    gap = Math.max(1, Math.floor(gap / shrinkFactor))
    swapped = false

    for (let i = 0; i + gap < a.length; i++) {
      const j = i + gap
      if (a[i]!.value > a[j]!.value) {
        const tmp = a[i]!
        a[i] = a[j]!
        a[j] = tmp
        swapped = true
      }
    }
  }

  return a
}
