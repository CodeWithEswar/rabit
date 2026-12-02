export interface CocktailSortElement {
  id: string
  value: number
  originalIndex: number
}

/**
 * Pure reference Cocktail Shaker Sort kernel operating in-place on a copy
 * of caller-owned input using strict `>` comparisons across inclusive bounds.
 */
export function cocktailShakerSort(
  input: readonly CocktailSortElement[],
): CocktailSortElement[] {
  const a = input.slice()
  let left = 0
  let right = a.length - 1

  while (left < right) {
    let swapped = false
    for (let i = left; i < right; i++) {
      if (a[i]!.value > a[i + 1]!.value) {
        const tmp = a[i]!
        a[i] = a[i + 1]!
        a[i + 1] = tmp
        swapped = true
      }
    }
    if (!swapped) break

    right--
    if (left >= right) break

    swapped = false
    for (let i = right; i > left; i--) {
      if (a[i - 1]!.value > a[i]!.value) {
        const tmp = a[i - 1]!
        a[i - 1] = a[i]!
        a[i] = tmp
        swapped = true
      }
    }
    if (!swapped) break

    left++
  }

  return a
}

export function verifyCocktailStability(
  sorted: readonly { value: number; initialIndex: number }[],
): boolean {
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!
    const curr = sorted[i]!
    if (prev.value > curr.value) return false
    if (prev.value === curr.value && prev.initialIndex > curr.initialIndex) {
      return false
    }
  }
  return true
}
