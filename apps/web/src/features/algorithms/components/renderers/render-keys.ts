/**
 * Resolves unique React keys for rendered array/slot items that may transiently
 * contain duplicate `item.id` values during out-of-place overwrites (such as
 * Merge Sort write-back steps before the original slot is overwritten).
 */
export function resolveUniqueItemKeys(
  items: ReadonlyArray<{ readonly id: string } | null | undefined>,
): string[] {
  const seen = new Set<string>()
  return items.map((item, idx) => {
    if (!item) return `hole-${idx}`
    if (!seen.has(item.id)) {
      seen.add(item.id)
      return item.id
    }
    return `${item.id}::dup-${idx}`
  })
}
