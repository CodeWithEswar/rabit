import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { DifferenceRepresentation } from "../../../structures/arrays/difference-array-state"
import { assertSafeDifferenceInteger } from "./schema"

/**
 * Reference standard difference construction:
 * D[0] = A[0], D[i] = A[i] - A[i-1] for 1 <= i < n.
 * Length = n. Metrics for n > 0: reads = 2n - 1, subtractions = n - 1, writes = n.
 */
export function buildStandardDifference(a: readonly number[]): number[] {
  const n = a.length
  const d = new Array<number>(n)
  if (n === 0) return d

  d[0] = assertSafeDifferenceInteger(a[0]!, "standard D[0]")
  for (let i = 1; i < n; i++) {
    d[i] = assertSafeDifferenceInteger(a[i]! - a[i - 1]!, `standard D[${i}]`)
  }
  return d
}

/**
 * Reference sentinel-padded closed difference construction:
 * D[0] = A[0], D[i] = A[i] - A[i-1], D[n] = -A[n-1]; A=[] -> [0].
 * Length = n + 1. Closed-signal invariant: sum(D[0..n]) === 0.
 * Metrics for n > 0: reads = 2n, subtractions = n - 1, negations = 1, writes = n + 1.
 */
export function buildPaddedDifference(a: readonly number[]): number[] {
  const n = a.length
  const d = new Array<number>(n + 1)
  if (n === 0) {
    d[0] = 0
    return d
  }

  d[0] = assertSafeDifferenceInteger(a[0]!, "padded D[0]")
  for (let i = 1; i < n; i++) {
    d[i] = assertSafeDifferenceInteger(a[i]! - a[i - 1]!, `padded D[${i}]`)
  }
  d[n] = assertSafeDifferenceInteger(-a[n - 1]!, `padded sentinel D[${n}]`)
  return d
}

export function verifyClosedSignalInvariant(d: readonly number[]): {
  sum: number
  valid: boolean
} {
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    sum = assertSafeDifferenceInteger(sum + d[i]!, `closed-signal D[${i}]`)
  }
  return { sum, valid: sum === 0 }
}

export function* buildDifferenceWithTrace(params: {
  values: readonly number[]
  representation: DifferenceRepresentation
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, number[], undefined> {
  const { values, representation, context } = params
  const n = values.length
  const diffLength = representation === "padded" ? n + 1 : n
  const d = new Array<number>(diffLength)

  yield context.record({
    type: "difference.construction.started",
    locationKey: "difference.initialize",
    payload: {
      representation,
      length: n,
      allocatedSlots: diffLength,
    },
  })

  if (n === 0) {
    if (representation === "padded") {
      d[0] = 0
      yield context.record({
        type: "difference.value.computed",
        locationKey: "difference.sentinel",
        metricDeltas: {
          writes: 1,
          differenceWrites: 1,
          sentinelWrites: 1,
        },
        payload: {
          targetIndex: 0,
          value: 0,
          isSubtraction: false,
          isNegation: false,
          isSentinel: true,
          formula: "D[0] = 0 (empty closed sentinel)",
          detail: "Empty padded array closes cumulative signal with single sentinel zero.",
        },
      })
    }

    yield context.record({
      type: "difference.construction.completed",
      locationKey: "difference.write",
      payload: {
        representation,
        difference: [...d],
        closedSignalSum: representation === "padded" ? 0 : null,
        closedSignalValid: representation === "padded" ? true : null,
      },
    })
    return d
  }

  // i = 0: D[0] = A[0]
  const a0 = assertSafeDifferenceInteger(values[0]!, "construction A[0]")
  yield context.record({
    type: "difference.operand.read",
    locationKey: "difference.read-current",
    metricDeltas: {
      reads: 1,
      inputReads: 1,
    },
    payload: {
      targetIndex: 0,
      readIndices: [0],
      readValues: [a0],
      readCount: 1,
      formula: `A[0] = ${a0}`,
    },
  })

  d[0] = a0
  yield context.record({
    type: "difference.value.computed",
    locationKey: "difference.initialize",
    metricDeltas: {
      writes: 1,
      differenceWrites: 1,
    },
    payload: {
      targetIndex: 0,
      value: a0,
      isSubtraction: false,
      isNegation: false,
      isSentinel: false,
      formula: `D[0] = A[0] = ${a0}`,
      detail: `Base term D[0] equals first element ${a0}.`,
    },
  })

  // 1 <= i < n: D[i] = A[i] - A[i-1] (exact reference kernel: reads A[i] and A[i-1])
  for (let i = 1; i < n; i++) {
    const cur = assertSafeDifferenceInteger(values[i]!, `construction A[${i}]`)
    const prev = assertSafeDifferenceInteger(values[i - 1]!, `construction A[${i - 1}]`)
    yield context.record({
      type: "difference.operand.read",
      locationKey: "difference.read-previous",
      metricDeltas: {
        reads: 2,
        inputReads: 2,
      },
      payload: {
        targetIndex: i,
        readIndices: [i, i - 1],
        readValues: [cur, prev],
        readCount: 2,
        formula: `A[${i}] (${cur}) - A[${i - 1}] (${prev})`,
      },
    })

    const diffVal = assertSafeDifferenceInteger(cur - prev, `D[${i}]`)
    d[i] = diffVal
    yield context.record({
      type: "difference.value.computed",
      locationKey: "difference.subtract",
      metricDeltas: {
        writes: 1,
        differenceWrites: 1,
        subtractions: 1,
      },
      payload: {
        targetIndex: i,
        value: diffVal,
        isSubtraction: true,
        isNegation: false,
        isSentinel: false,
        formula: `D[${i}] = ${cur} - (${prev}) = ${diffVal}`,
        detail: `Adjacent discrete difference between indices ${i} and ${i - 1}.`,
      },
    })
  }

  // Sentinel slot for padded representation: D[n] = -A[n-1]
  if (representation === "padded") {
    const last = assertSafeDifferenceInteger(values[n - 1]!, `sentinel A[${n - 1}]`)
    yield context.record({
      type: "difference.operand.read",
      locationKey: "difference.sentinel",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
      },
      payload: {
        targetIndex: n,
        readIndices: [n - 1],
        readValues: [last],
        readCount: 1,
        formula: `0 - A[${n - 1}] = -(${last})`,
      },
    })

    const sentinelVal = assertSafeDifferenceInteger(-last, `sentinel D[${n}]`)
    d[n] = sentinelVal
    yield context.record({
      type: "difference.value.computed",
      locationKey: "difference.sentinel",
      metricDeltas: {
        writes: 1,
        differenceWrites: 1,
        sentinelWrites: 1,
      },
      payload: {
        targetIndex: n,
        value: sentinelVal,
        isSubtraction: false,
        isNegation: true,
        isSentinel: true,
        formula: `D[${n}] = 0 - (${last}) = ${sentinelVal}`,
        detail: `Sentinel closes cumulative signal: sum(D[0..${n}]) = 0.`,
      },
    })
  }

  const closed =
    representation === "padded" ? verifyClosedSignalInvariant(d) : { sum: null, valid: null }

  yield context.record({
    type: "difference.construction.completed",
    locationKey: "difference.write",
    payload: {
      representation,
      difference: [...d],
      closedSignalSum: closed.sum,
      closedSignalValid: closed.valid,
    },
  })

  return d
}
