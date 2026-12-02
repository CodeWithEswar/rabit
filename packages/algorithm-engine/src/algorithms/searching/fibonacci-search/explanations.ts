import type { FibonacciSearchMode } from "../../../structures/search/fibonacci-search-state"

export function explainFibonacciGenerationStart(arrayLength: number) {
  return {
    key: "fibonacci.generation_started",
    summary: `Initializing covering Fibonacci triple for array length ${arrayLength}.`,
    detail: `Start with fibM2 = 0, fibM1 = 1, fibM = 1 and iterate additions until fibM >= ${arrayLength}.`,
  }
}

export function explainFibonacciNumberGenerated(params: {
  prev2: number
  prev1: number
  nextValue: number
  arrayLength: number
}) {
  return {
    key: "fibonacci.number_generated",
    summary: `${params.prev2} + ${params.prev1} = ${params.nextValue}.`,
    detail:
      params.nextValue >= params.arrayLength
        ? `${params.prev2} + ${params.prev1} = ${params.nextValue}. This is the smallest Fibonacci number greater than or equal to array length ${params.arrayLength}.`
        : `${params.nextValue} < ${params.arrayLength}; advance triple and continue Fibonacci generation.`,
  }
}

export function explainFibonacciInitialWindow(params: {
  fibM2: number
  fibM1: number
  fibM: number
  arrayLength: number
  additions: number
}) {
  return {
    key: "fibonacci.initial_window_selected",
    summary: `Selected covering window F(m) = ${params.fibM} -> (${params.fibM2}, ${params.fibM1}, ${params.fibM}).`,
    detail: `Conceptual Fibonacci window size ${params.fibM} covers ${params.arrayLength} real elements after ${params.additions} initialization addition(s).`,
  }
}

export function explainFibonacciOffsetInitialized() {
  return {
    key: "fibonacci.offset_initialized",
    summary: "Initialized excluded prefix offset = -1.",
    detail:
      "offset = -1 indicates zero prefix indices are excluded before searching begins.",
  }
}

export function explainFibonacciProbeCalculated(params: {
  offset: number
  fibM2: number
  rawIndex: number
  maxIndex: number
  clampedIndex: number
  wasClamped: boolean
}) {
  return {
    key: "fibonacci.probe_calculated",
    summary: params.wasClamped
      ? `Probe = min(${params.offset} + ${params.fibM2}, ${params.maxIndex}) = ${params.clampedIndex} (clamped from ${params.rawIndex}).`
      : `Offset ${params.offset} plus Fibonacci value ${params.fibM2} gives probe index ${params.clampedIndex}.`,
    detail: params.wasClamped
      ? `Raw probe ${params.rawIndex} exceeded maximum valid index ${params.maxIndex}; clamped safely to ${params.clampedIndex}.`
      : `min(${params.offset} + ${params.fibM2}, ${params.maxIndex}) = ${params.clampedIndex}.`,
  }
}

export function explainFibonacciComparison(params: {
  probeIndex: number
  probeValue: number
  target: number
  mode: FibonacciSearchMode
}) {
  if (params.probeValue < params.target) {
    return {
      key: "fibonacci.partition_right",
      summary: `${params.probeValue} < ${params.target}. Continue in the right partition.`,
      detail: `Index ${params.probeIndex} (${params.probeValue}) is strictly smaller than target ${params.target}; prefix [0..${params.probeIndex}] cannot match.`,
    }
  }
  if (params.probeValue === params.target) {
    return params.mode === "any-match"
      ? {
          key: "fibonacci.match_found",
          summary: `Index ${params.probeIndex} contains ${params.target}. Return matching index.`,
          detail: `a[${params.probeIndex}] = ${params.probeValue} equals target ${params.target} in any-match mode.`,
        }
      : {
          key: "fibonacci.provisional_left",
          summary: `Index ${params.probeIndex} matches ${params.target}; record candidate and reduce left.`,
          detail: `Recorded provisional match ${params.probeIndex}. Reduce leftward keeping offset unchanged to check for earlier duplicates.`,
        }
  }
  return {
    key: "fibonacci.partition_left",
    summary: `${params.probeValue} exceeds ${params.target}. Reduce the Fibonacci window toward the left.`,
    detail: `Every index >= ${params.probeIndex} exceeds target ${params.target}; exclude right partition keeping offset unchanged.`,
  }
}

export function explainFibonacciWindowUpdated(params: {
  direction: "left" | "right"
  prevFibM2: number
  prevFibM1: number
  prevFibM: number
  fibM2: number
  fibM1: number
  fibM: number
}) {
  return {
    key: "fibonacci.window_updated",
    summary: `Reduced ${params.direction}: (${params.prevFibM2}, ${params.prevFibM1}, ${params.prevFibM}) -> (${params.fibM2}, ${params.fibM1}, ${params.fibM}).`,
    detail:
      params.direction === "right"
        ? `Right shift sets fibM = fibM1 (${params.prevFibM1}), fibM1 = fibM2 (${params.prevFibM2}), fibM2 = ${params.fibM2}.`
        : `Left shift sets fibM = fibM2 (${params.prevFibM2}), fibM1 = fibM1 - fibM2 (${params.fibM1}), fibM2 = ${params.fibM2}.`,
  }
}

export function explainFibonacciFinalCandidate(params: {
  finalIndex: number
  value: number
  target: number
  matched: boolean
}) {
  return {
    key: "fibonacci.final_candidate",
    summary: params.matched
      ? `Final candidate index ${params.finalIndex} matches ${params.target}!`
      : `Final candidate a[${params.finalIndex}] = ${params.value} does not match ${params.target}.`,
    detail: `fibM1 === 1 left one remaining candidate at offset + 1 = ${params.finalIndex}.`,
  }
}
