import type { FibonacciSequenceStep } from "../../../structures/search/fibonacci-search-state"

export interface FibonacciTriple {
  fibM2: number
  fibM1: number
  fibM: number
}

export interface CoveringFibonacciResult extends FibonacciTriple {
  sequence: number[]
  steps: FibonacciSequenceStep[]
  additions: number
}

/**
 * Generates Fibonacci numbers iteratively until fibM >= n, matching the canonical
 * constant-space Fibonacci initialization while capturing steps for visualization.
 */
export function generateCoveringFibonacciTriple(
  n: number,
): CoveringFibonacciResult {
  const safeN = Math.max(0, Math.floor(n))
  let fibM2 = 0
  let fibM1 = 1
  let fibM = 1
  const sequence = [0, 1, 1]
  const steps: FibonacciSequenceStep[] = []
  let additions = 0

  while (fibM < safeN) {
    additions += 1
    fibM2 = fibM1
    fibM1 = fibM
    fibM = fibM1 + fibM2
    sequence.push(fibM)
    steps.push({
      step: additions,
      prev2: fibM2,
      prev1: fibM1,
      nextValue: fibM,
      sequenceIndex: sequence.length - 1,
    })
  }

  return {
    fibM2,
    fibM1,
    fibM,
    sequence,
    steps,
    additions,
  }
}

export const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2

export function computeFibonacciAtIndex(index: number): {
  index: number
  value: number
  prev2: number
  prev1: number
  sequence: number[]
  ratio: number | null
  goldenDiff: number | null
  approximation: number
} {
  const safeIdx = Math.max(2, Math.min(35, Math.floor(index)))
  let prev2 = 0
  let prev1 = 1
  const sequence = [0, 1]
  for (let k = 2; k <= safeIdx; k++) {
    const nextVal = prev2 + prev1
    sequence.push(nextVal)
    prev2 = prev1
    prev1 = nextVal
  }
  const value = prev1
  const fibPrev = sequence[sequence.length - 2] ?? 1
  const fibPrev2 = sequence[sequence.length - 3] ?? 0
  const ratio = fibPrev > 0 ? value / fibPrev : null
  const goldenDiff = ratio !== null ? Math.abs(ratio - GOLDEN_RATIO) : null
  const approximation = Math.pow(GOLDEN_RATIO, safeIdx) / Math.sqrt(5)

  return {
    index: safeIdx,
    value,
    prev2: fibPrev2,
    prev1: fibPrev,
    sequence,
    ratio,
    goldenDiff,
    approximation,
  }
}
