export interface FibonacciProbeCalculation {
  offset: number
  fibM2: number
  rawIndex: number
  maxIndex: number
  clampedIndex: number
  wasClamped: boolean
}

export function calculateFibonacciProbe(params: {
  offset: number
  fibM2: number
  arrayLength: number
}): FibonacciProbeCalculation {
  const maxIndex = Math.max(0, params.arrayLength - 1)
  const rawIndex = params.offset + params.fibM2
  const clampedIndex = Math.min(rawIndex, maxIndex)
  return {
    offset: params.offset,
    fibM2: params.fibM2,
    rawIndex,
    maxIndex,
    clampedIndex,
    wasClamped: clampedIndex !== rawIndex,
  }
}
