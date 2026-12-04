import type { RotationCycleInfo } from "../../../structures/arrays/array-rotation-state"
import { computeGcd } from "../../../structures/math/gcd"
import { positiveModulo } from "../../../structures/math/positive-modulo"

export interface CycleDecompositionSummary {
  n: number
  d: number
  gcd: number
  cyclesCount: number
  cycleLength: number
  cycles: RotationCycleInfo[]
}

/**
 * Computes exact disjoint modular juggling cycles for (n, d).
 * For d = 0 and n > 0, decomposes into n trivial 1-element fixed cycles.
 */
export function computeRotationCycles(
  n: number,
  d: number,
): CycleDecompositionSummary {
  if (n <= 0) {
    return {
      n: 0,
      d: 0,
      gcd: 0,
      cyclesCount: 0,
      cycleLength: 0,
      cycles: [],
    }
  }
  const normalizedD = positiveModulo(d, n)
  const gcd = computeGcd(n, normalizedD)
  const cyclesCount = gcd
  const cycleLength = Math.floor(n / gcd)
  const cycles: RotationCycleInfo[] = []

  for (let start = 0; start < gcd; start++) {
    const sequence: number[] = [start]
    let current = start
    for (let step = 0; step < cycleLength; step++) {
      current = positiveModulo(current + normalizedD, n)
      sequence.push(current)
    }
    cycles.push({
      cycleIndex: start + 1,
      startIndex: start,
      length: cycleLength,
      sequence,
      completed: false,
    })
  }

  return {
    n,
    d: normalizedD,
    gcd,
    cyclesCount,
    cycleLength,
    cycles,
  }
}
