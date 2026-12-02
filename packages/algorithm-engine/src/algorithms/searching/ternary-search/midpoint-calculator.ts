export interface TernaryMidpointCalculation {
  low: number
  high: number
  remaining: number
  third: number
  mid1: number
  mid2: number
  midpointsCoincide: boolean
}

/**
 * Computes iterative inclusive Ternary Search third stride and dual midpoint indices
 * using safe integer division without bitwise operators.
 */
export function calculateTernaryMidpoints(
  low: number,
  high: number,
): TernaryMidpointCalculation {
  if (low > high) {
    return {
      low,
      high,
      remaining: 0,
      third: 0,
      mid1: low,
      mid2: high,
      midpointsCoincide: false,
    }
  }
  const remaining = high - low + 1
  const third = Math.floor((high - low) / 3)
  const mid1 = low + third
  const mid2 = high - third
  return {
    low,
    high,
    remaining,
    third,
    mid1,
    mid2,
    midpointsCoincide: mid1 === mid2,
  }
}
