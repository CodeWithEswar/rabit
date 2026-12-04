import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { RotationDirection } from "../../../structures/arrays/array-rotation-state"
import type { ArraySlot } from "../../../structures/arrays/array-storage"
import { reverseRangeKernel } from "../../../structures/arrays/reverse-range"

export interface ReversalRotationResult {
  reads: number
  writes: number
  swaps: number
  tempAssignments: number
  pointerUpdates: number
  reversalConditionEvaluations: number
  reversalPhases: number
}

/**
 * Three-reversal rotation reusing shared reverseRangeKernel from Array Reversal:
 *   Left rotation by k:  reverse(0, k - 1), reverse(k, n - 1), reverse(0, n - 1)
 *   Right rotation by k: reverse(0, n - 1), reverse(0, k - 1), reverse(k, n - 1)
 */
export function* runThreeReversalRotation(params: {
  slots: ArraySlot[]
  logicalLength: number
  normalizedDistance: number
  direction: RotationDirection
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, ReversalRotationResult, void> {
  const { slots, logicalLength: n, normalizedDistance: k, direction, context } =
    params

  const phases: {
    phaseId: string
    phaseNumber: number
    title: string
    start: number
    end: number
    locationKey: string
  }[] =
    direction === "left"
      ? [
          {
            phaseId: "phase-1",
            phaseNumber: 1,
            title: "Reverse first segment [0..k-1]",
            start: 0,
            end: k - 1,
            locationKey: "reversal.phase.first",
          },
          {
            phaseId: "phase-2",
            phaseNumber: 2,
            title: "Reverse remaining segment [k..n-1]",
            start: k,
            end: n - 1,
            locationKey: "reversal.phase.second",
          },
          {
            phaseId: "phase-3",
            phaseNumber: 3,
            title: "Reverse entire array [0..n-1]",
            start: 0,
            end: n - 1,
            locationKey: "reversal.phase.third",
          },
        ]
      : [
          {
            phaseId: "phase-1",
            phaseNumber: 1,
            title: "Reverse entire array [0..n-1]",
            start: 0,
            end: n - 1,
            locationKey: "reversal.phase.first",
          },
          {
            phaseId: "phase-2",
            phaseNumber: 2,
            title: "Reverse first segment [0..k-1]",
            start: 0,
            end: k - 1,
            locationKey: "reversal.phase.second",
          },
          {
            phaseId: "phase-3",
            phaseNumber: 3,
            title: "Reverse remaining segment [k..n-1]",
            start: k,
            end: n - 1,
            locationKey: "reversal.phase.third",
          },
        ]

  let reads = 0
  let writes = 0
  let swaps = 0
  let tempAssignments = 0
  let pointerUpdates = 0
  let reversalConditionEvaluations = 0

  for (const phase of phases) {
    yield context.record({
      type: "rotation.phase.started",
      locationKey: phase.locationKey,
      metricDeltas: { reversalPhases: 1 },
      payload: {
        phaseId: phase.phaseId,
        phaseNumber: phase.phaseNumber,
        title: phase.title,
        start: phase.start,
        end: phase.end,
      },
    })

    const child = yield* reverseRangeKernel({
      slots,
      logicalLength: n,
      start: phase.start,
      end: phase.end,
      strategy: "iterative",
      countInitialPointers: false,
      context,
      locationKeys: {
        initLeft: phase.locationKey,
        initRight: phase.locationKey,
        checkCondition: phase.locationKey,
        captureTemp: "reversal.swap.capture",
        readRight: "reversal.swap.capture",
        writeLeft: "reversal.swap.write-left",
        writeRight: "reversal.swap.write-right",
        complete: "reversal.swap.write-right",
        advanceLeft: "reversal.swap.write-right",
        advanceRight: "reversal.swap.write-right",
        finalizeCenter: phase.locationKey,
      },
    })

    reads += child.reads
    writes += child.writes
    swaps += child.swaps
    tempAssignments += child.tempAssignments
    pointerUpdates += child.pointerUpdates
    reversalConditionEvaluations += child.conditionEvaluations

    yield context.record({
      type: "rotation.phase.completed",
      locationKey: phase.locationKey,
      payload: {
        phaseId: phase.phaseId,
        phaseNumber: phase.phaseNumber,
        start: phase.start,
        end: phase.end,
        swaps: child.swaps,
        reads: child.reads,
        writes: child.writes,
      },
    })
  }

  return {
    reads,
    writes,
    swaps,
    tempAssignments,
    pointerUpdates,
    reversalConditionEvaluations,
    reversalPhases: 3,
  }
}
