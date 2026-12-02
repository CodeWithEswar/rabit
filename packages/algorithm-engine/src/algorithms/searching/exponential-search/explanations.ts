export function explainInitialProbe(
  value: number,
  target: number,
): { matched: boolean; exceeded: boolean; summary: string } {
  if (value === target) {
    return {
      matched: true,
      exceeded: false,
      summary: `Index 0 contains ${value} === ${target}. Return index 0 immediately.`,
    }
  }
  if (value > target) {
    return {
      matched: false,
      exceeded: true,
      summary: `Index 0 contains ${value} > ${target}. Because array is sorted, target cannot exist; return -1.`,
    }
  }
  return {
    matched: false,
    exceeded: false,
    summary: `Index 0 contains ${value} < ${target}. Start exponential doubling at bound = 1.`,
  }
}

export function explainExpansionCheck(
  bound: number,
  value: number,
  target: number,
): string {
  if (value >= target) {
    return `Index ${bound} contains ${value} >= ${target}. Expansion stops and Binary Search begins inside [${Math.floor(bound / 2) + 1}, ${bound}].`
  }
  return `Index ${bound} contains ${value} < ${target}. Double expansion bound to ${bound * 2}.`
}
