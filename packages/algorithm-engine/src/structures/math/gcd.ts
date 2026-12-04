import type { ExecutionContextInterface } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type { RotationGcdStep } from "../arrays/array-rotation-state"

export interface GcdLocationKeys {
  init: string
  condition: string
  remainder: string
  update: string
  done: string
}

export const DEFAULT_GCD_LOCATION_KEYS: GcdLocationKeys = {
  init: "gcd.initialize",
  condition: "gcd.condition",
  remainder: "gcd.remainder",
  update: "gcd.update",
  done: "gcd.return",
}

/**
 * Pure iterative Euclidean GCD for validated non-negative finite integers.
 */
export function computeGcd(a: number, b: number): number {
  if (
    !Number.isFinite(a) ||
    !Number.isInteger(a) ||
    a < 0 ||
    !Number.isFinite(b) ||
    !Number.isInteger(b) ||
    b < 0
  ) {
    throw new RangeError(
      `computeGcd requires non-negative integer operands; received (${String(a)}, ${String(b)}).`,
    )
  }
  let left = a
  let right = b
  while (right !== 0) {
    const remainder = left % right
    left = right
    right = remainder
  }
  return left
}

export interface GcdTraceResult {
  gcd: number
  remainderOperations: number
  steps: RotationGcdStep[]
}

/**
 * Traces iterative Euclidean division steps for educational math & juggling inspection.
 */
export function* executeEuclideanGcdWithTrace(params: {
  a: number
  b: number
  context: ExecutionContextInterface<ExecutionEvent>
  locationKeys?: Partial<GcdLocationKeys>
}): Generator<ExecutionEvent, GcdTraceResult, void> {
  const { a, b, context } = params
  if (
    !Number.isFinite(a) ||
    !Number.isInteger(a) ||
    a < 0 ||
    !Number.isFinite(b) ||
    !Number.isInteger(b) ||
    b < 0
  ) {
    throw new RangeError(
      `executeEuclideanGcdWithTrace requires non-negative integers; received (${String(a)}, ${String(b)}).`,
    )
  }
  const keys: GcdLocationKeys = {
    ...DEFAULT_GCD_LOCATION_KEYS,
    ...params.locationKeys,
  }

  yield context.record({
    type: "math.gcd.started",
    locationKey: keys.init,
    payload: { a, b },
    explanation: {
      key: "math.gcd.started",
      summary: `Initialize Euclidean GCD(${a}, ${b}).`,
    },
  })

  let left = a
  let right = b
  const steps: RotationGcdStep[] = []
  let stepNumber = 0

  while (right !== 0) {
    stepNumber += 1
    const quotient = Math.trunc(left / right)
    const remainder = left % right
    const stepRecord: RotationGcdStep = {
      step: stepNumber,
      dividend: left,
      divisor: right,
      quotient,
      remainder,
    }
    steps.push(stepRecord)

    yield context.record({
      type: "math.gcd.remainder",
      locationKey: keys.remainder,
      metricDeltas: { gcdRemainderOperations: 1 },
      payload: {
        step: stepNumber,
        dividend: left,
        divisor: right,
        quotient,
        remainder,
        nextA: right,
        nextB: remainder,
      },
      explanation: {
        key: "math.gcd.remainder",
        summary: `Step ${stepNumber}: ${left} = ${quotient} × ${right} + ${remainder} (remainder = ${remainder}).`,
      },
    })

    left = right
    right = remainder
  }

  yield context.record({
    type: "math.gcd.completed",
    locationKey: keys.done,
    payload: {
      initialA: a,
      initialB: b,
      gcd: left,
      remainderOperations: steps.length,
      steps,
    },
    explanation: {
      key: "math.gcd.completed",
      summary: `Euclidean GCD(${a}, ${b}) = ${left} in ${steps.length} division step(s).`,
    },
  })

  return {
    gcd: left,
    remainderOperations: steps.length,
    steps,
  }
}
