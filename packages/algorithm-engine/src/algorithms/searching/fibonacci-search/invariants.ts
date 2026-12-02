import type { UniversalVisualizationState } from "../../../core/contracts"

export interface FibonacciSearchInvariantReport {
  valid: boolean
  violations: string[]
}

export function verifyFibonacciSearchInvariants(
  state: Readonly<UniversalVisualizationState>,
  originalValues: readonly number[],
): FibonacciSearchInvariantReport {
  const violations: string[] = []
  const fs = state.fibonacciSearchState
  if (!fs) {
    return { valid: true, violations: [] }
  }

  // Input immutability
  if (state.items.length !== originalValues.length) {
    violations.push(
      `Array length mutated: expected ${originalValues.length}, got ${state.items.length}.`,
    )
  } else {
    for (let i = 0; i < originalValues.length; i++) {
      if (state.items[i]?.value !== originalValues[i]) {
        violations.push(
          `Element at [${i}] mutated: expected ${originalValues[i]}, got ${state.items[i]?.value}.`,
        )
        break
      }
    }
  }

  // Fibonacci invariant: fibM = fibM1 + fibM2 and nonnegative
  if (fs.fibM < 0 || fs.fibM1 < 0 || fs.fibM2 < 0) {
    violations.push(
      `Negative Fibonacci window member detected: (${fs.fibM2}, ${fs.fibM1}, ${fs.fibM}).`,
    )
  }
  if (fs.fibM !== fs.fibM1 + fs.fibM2) {
    violations.push(
      `Fibonacci invariant broken: fibM=${fs.fibM} != fibM1(${fs.fibM1}) + fibM2(${fs.fibM2}).`,
    )
  }

  // Inspected indices remain within [0, n - 1]
  for (const idx of fs.inspectedIndices) {
    if (idx < 0 || idx >= fs.arrayLength) {
      violations.push(
        `Out-of-bounds read index ${idx} for length ${fs.arrayLength}.`,
      )
    }
  }

  // Offset remains strictly bounded and monotone
  if (fs.offset < -1 || (fs.arrayLength > 0 && fs.offset >= fs.arrayLength)) {
    violations.push(
      `Invalid offset ${fs.offset} for array length ${fs.arrayLength}.`,
    )
  }
  for (let i = 0; i <= fs.offset && i < fs.arrayLength; i++) {
    const val = state.items[i]?.value
    if (val !== undefined && val >= fs.target) {
      violations.push(
        `Offset invariant violated at index ${i}: a[${i}]=${val} >= target ${fs.target}.`,
      )
      break
    }
  }

  if (fs.bestMatchIndex !== null) {
    const val = state.items[fs.bestMatchIndex]?.value
    if (val !== fs.target) {
      violations.push(
        `Recorded best match index ${fs.bestMatchIndex} holds ${val} instead of ${fs.target}.`,
      )
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  }
}
