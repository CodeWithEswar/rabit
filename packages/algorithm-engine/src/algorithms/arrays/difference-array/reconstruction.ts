import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { DifferenceRepresentation } from "../../../structures/arrays/difference-array-state"
import { assertSafeDifferenceInteger } from "./schema"

/**
 * Canonical non-mutating prefix reconstruction recovering n logical values from D:
 * A'[i] = sum(D[0..i]) for 0 <= i < logicalLength, using Θ(1) extra workspace beyond output.
 */
export function reconstructFromDifference(
  d: readonly number[],
  logicalLength: number,
): number[] {
  if (!Number.isSafeInteger(logicalLength) || logicalLength < 0) {
    throw new Error(`Invalid logicalLength ${logicalLength} for reconstruction.`)
  }
  if (d.length < logicalLength) {
    throw new Error(
      `Difference buffer length (${d.length}) is smaller than logicalLength (${logicalLength}).`,
    )
  }
  const result = new Array<number>(logicalLength)
  let running = 0
  for (let i = 0; i < logicalLength; i++) {
    running = assertSafeDifferenceInteger(
      running + d[i]!,
      `reconstruct[${i}]`,
    )
    result[i] = running
  }
  return result
}

export function* reconstructWithTrace(params: {
  difference: readonly number[]
  logicalLength: number
  representation: DifferenceRepresentation
  verifySentinel?: boolean
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, number[], undefined> {
  const {
    difference,
    logicalLength,
    representation,
    verifySentinel = false,
    context,
  } = params

  yield context.record({
    type: "difference.reconstruction.started",
    locationKey: "reconstruction.initialize",
    metricDeltas:
      logicalLength > 0
        ? {
            allocationCount: 1,
            allocatedSlotCount: logicalLength,
          }
        : {},
    payload: {
      logicalLength,
      representation,
    },
  })

  const output = new Array<number>(logicalLength)
  let running = 0

  for (let i = 0; i < logicalLength; i++) {
    const diffVal = assertSafeDifferenceInteger(
      difference[i]!,
      `reconstruction D[${i}]`,
    )
    const prevRunning = running
    running = assertSafeDifferenceInteger(
      running + diffVal,
      `reconstruction running[${i}]`,
    )

    yield context.record({
      type: "difference.accumulator.updated",
      locationKey: "reconstruction.read",
      metricDeltas: {
        reads: 1,
        differenceReads: 1,
        additions: 1,
      },
      payload: {
        index: i,
        diffValue: diffVal,
        prevRunningSum: prevRunning,
        nextRunningSum: running,
      },
    })

    output[i] = running
    yield context.record({
      type: "difference.output.written",
      locationKey: "reconstruction.write",
      metricDeltas: {
        outputWrites: 1,
      },
      payload: {
        index: i,
        value: running,
      },
    })
  }

  let sentinelVerified = false
  if (verifySentinel && representation === "padded" && difference.length === logicalLength + 1) {
    const sentinel = assertSafeDifferenceInteger(
      difference[logicalLength]!,
      `sentinel verify D[${logicalLength}]`,
    )
    const closedTotal = assertSafeDifferenceInteger(
      running + sentinel,
      "sentinel closed verification",
    )
    sentinelVerified = closedTotal === 0
    yield context.record({
      type: "difference.reconstruction.completed",
      locationKey: "reconstruction.accumulate",
      metricDeltas: {
        reads: 1,
        differenceReads: 1,
        additions: 1,
      },
      payload: {
        output: [...output],
        sentinelVerified,
        closedTotal,
      },
    })
    return output
  }

  yield context.record({
    type: "difference.reconstruction.completed",
    locationKey: "reconstruction.accumulate",
    payload: {
      output: [...output],
      sentinelVerified: false,
      closedTotal: null,
    },
  })

  return output
}
