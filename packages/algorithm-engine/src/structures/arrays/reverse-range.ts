import type { ExecutionContextInterface } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import { createRecursionFrameId } from "../recursion/call-frame"
import {
  DEFAULT_SWAP_LOCATION_KEYS,
  swapSlotsWithTrace,
  type SwapLocationKeys,
} from "./swap"
import { slotsToLogicalArray, type ArraySlot } from "./array-storage"

export interface RangeReversalLocationKeys extends SwapLocationKeys {
  initLeft: string
  initRight: string
  checkCondition: string
  advanceLeft: string
  advanceRight: string
  recursiveEnter: string
  recursiveBaseCase: string
  recursiveCall: string
  recursiveReturn: string
  finalizeCenter: string
}

export const DEFAULT_RANGE_REVERSAL_LOCATION_KEYS: RangeReversalLocationKeys = {
  ...DEFAULT_SWAP_LOCATION_KEYS,
  initLeft: "initialize.left",
  initRight: "initialize.right",
  checkCondition: "check.condition",
  advanceLeft: "pointer.advance-left",
  advanceRight: "pointer.advance-right",
  recursiveEnter: "recursive.enter",
  recursiveBaseCase: "recursive.base-case",
  recursiveCall: "recursive.call",
  recursiveReturn: "recursive.return",
  finalizeCenter: "check.condition",
}

export interface ReverseRangeKernelResult {
  start: number
  end: number
  spanLength: number
  swaps: number
  reads: number
  writes: number
  tempAssignments: number
  conditionEvaluations: number
  pointerUpdates: number
  finalizedIndices: number[]
  recursiveCalls: number
  maxRecursionDepth: number
}

/**
 * Computes exact inclusive bounds for either a full-array or explicit partial-range reversal.
 * Never silently repairs or swaps invalid endpoints; callers validate before executing.
 */
export function resolveReversalRangeBounds(
  logicalLength: number,
  rangeMode: { kind: "full" } | { kind: "partial"; start: number; end: number },
): { start: number; end: number; spanLength: number } {
  if (rangeMode.kind === "full") {
    const start = 0
    const end = logicalLength - 1
    return {
      start,
      end,
      spanLength: logicalLength,
    }
  }
  return {
    start: rangeMode.start,
    end: rangeMode.end,
    spanLength:
      rangeMode.end >= rangeMode.start ? rangeMode.end - rangeMode.start + 1 : 0,
  }
}

/**
 * Reusable in-place inclusive range-reversal kernel for `[start, end]`.
 * Shared between Array Reversal (Phase 20.3.04) and upcoming Array Rotation (Phase 20.3.05).
 */
export function* reverseRangeKernel(params: {
  slots: ArraySlot[]
  logicalLength: number
  start: number
  end: number
  strategy?: "iterative" | "recursive"
  countInitialPointers?: boolean
  context: ExecutionContextInterface<ExecutionEvent>
  locationKeys?: Partial<RangeReversalLocationKeys>
}): Generator<ExecutionEvent, ReverseRangeKernelResult, void> {
  const {
    slots,
    logicalLength,
    start,
    end,
    strategy = "iterative",
    countInitialPointers = true,
    context,
  } = params
  const keys: RangeReversalLocationKeys = {
    ...DEFAULT_RANGE_REVERSAL_LOCATION_KEYS,
    ...params.locationKeys,
  }

  const spanLength = logicalLength === 0 || end < start ? 0 : end - start + 1
  const expectedSwaps = Math.floor(spanLength / 2)
  const finalized = new Set<number>()

  if (logicalLength === 0 || spanLength === 0) {
    if (strategy === "recursive") {
      const frameId = createRecursionFrameId(
        "reverseRange",
        0,
        start,
        Math.max(start, end + 1),
        "root",
      )
      yield context.record({
        type: "recursion.entered",
        locationKey: keys.recursiveEnter,
        payload: {
          frameId,
          parentId: null,
          depth: 0,
          functionName: "reverseRange",
          lo: start,
          hi: end,
          values: [],
          side: "root",
        },
      })
      yield context.record({
        type: "function.call",
        locationKey: keys.recursiveEnter,
        payload: {
          frameId,
          parentFrameId: null,
          functionName: "reverseRange",
          left: start,
          right: end,
          depth: 1,
        },
      })
      yield context.record({
        type: "condition.evaluated",
        locationKey: keys.recursiveBaseCase,
        metricDeltas: { conditionEvaluations: 1 },
        payload: {
          left: start,
          right: end,
          holds: false,
          kind: "base-case-ge",
        },
      })
      yield context.record({
        type: "recursion.base_case",
        locationKey: keys.recursiveBaseCase,
        payload: { frameId, lo: start, hi: end },
      })
      yield context.record({
        type: "function.base-case",
        locationKey: keys.recursiveBaseCase,
        payload: {
          frameId,
          left: start,
          right: end,
          depth: 1,
          reason: "Empty range requires zero swaps.",
        },
      })
      yield context.record({
        type: "recursion.returned",
        locationKey: keys.recursiveReturn,
        metricDeltas: { recursiveReturns: 1 },
        payload: {
          frameId,
          parentId: null,
          lo: start,
          hi: end + 1,
          depth: 0,
          sortedValues: [],
        },
      })
      return {
        start,
        end,
        spanLength: 0,
        swaps: 0,
        reads: 0,
        writes: 0,
        tempAssignments: 0,
        conditionEvaluations: 1,
        pointerUpdates: 0,
        finalizedIndices: [],
        recursiveCalls: 1,
        maxRecursionDepth: 1,
      }
    }

    yield context.record({
      type: "pointer.move",
      locationKey: keys.initLeft,
      metricDeltas: { pointerUpdates: 1 },
      payload: { name: "left", index: start, role: "primary" },
    })
    yield context.record({
      type: "pointer.move",
      locationKey: keys.initRight,
      metricDeltas: { pointerUpdates: 1 },
      payload: { name: "right", index: end, role: "secondary" },
    })
    yield context.record({
      type: "condition.evaluated",
      locationKey: keys.checkCondition,
      metricDeltas: { conditionEvaluations: 1 },
      payload: {
        left: start,
        right: end,
        holds: false,
        kind: "while-left-lt-right",
      },
    })
    return {
      start,
      end,
      spanLength: 0,
      swaps: 0,
      reads: 0,
      writes: 0,
      tempAssignments: 0,
      conditionEvaluations: 1,
      pointerUpdates: 2,
      finalizedIndices: [],
      recursiveCalls: 0,
      maxRecursionDepth: 0,
    }
  }

  let swaps = 0
  let reads = 0
  let writes = 0
  let tempAssignments = 0
  let conditionEvaluations = 0
  let pointerUpdates = 0
  let recursiveCalls = 0
  let maxRecursionDepth = 0

  if (strategy === "iterative") {
    let left = start
    let right = end

    yield context.record({
      type: "pointer.move",
      locationKey: keys.initLeft,
      metricDeltas: countInitialPointers ? { pointerUpdates: 1 } : undefined,
      payload: { name: "left", index: left, role: "primary" },
    })
    yield context.record({
      type: "variable.set",
      locationKey: keys.initLeft,
      payload: { name: "left", value: left, scope: "local" },
    })
    if (countInitialPointers) {
      pointerUpdates += 1
    }

    yield context.record({
      type: "pointer.move",
      locationKey: keys.initRight,
      metricDeltas: countInitialPointers ? { pointerUpdates: 1 } : undefined,
      payload: { name: "right", index: right, role: "secondary" },
    })
    yield context.record({
      type: "variable.set",
      locationKey: keys.initRight,
      payload: { name: "right", value: right, scope: "local" },
    })
    if (countInitialPointers) {
      pointerUpdates += 1
    }

    let iteration = 0
    while (left < right) {
      iteration += 1
      conditionEvaluations += 1
      yield context.record({
        type: "condition.evaluated",
        locationKey: keys.checkCondition,
        metricDeltas: { conditionEvaluations: 1 },
        payload: {
          left,
          right,
          holds: true,
          kind: "while-left-lt-right",
          iteration,
        },
        explanation: {
          key: "reversal.condition.true",
          summary: `Condition left (${left}) < right (${right}) holds; proceed to swap pair #${swaps + 1}.`,
        },
      })

      const stepRes = yield* swapSlotsWithTrace({
        slots,
        left,
        right,
        context,
        swapNumber: swaps + 1,
        totalSwaps: expectedSwaps,
        locationKeys: keys,
      })
      swaps += 1
      reads += stepRes.reads
      writes += stepRes.writes
      tempAssignments += stepRes.tempAssignments

      finalized.add(left)
      finalized.add(right)
      yield context.record({
        type: "range.finalized",
        locationKey: keys.complete,
        metricDeltas: { finalizedElements: 2 },
        payload: {
          leftIndex: left,
          rightIndex: right,
          rangeStart: start,
          rangeEnd: end,
          finalizedIndices: Array.from(finalized).sort((a, b) => a - b),
        },
        explanation: {
          key: "reversal.range.finalized",
          summary: `Finalized symmetric pair A[${left}] and A[${right}].`,
        },
      })

      left += 1
      pointerUpdates += 1
      yield context.record({
        type: "pointer.move",
        locationKey: keys.advanceLeft,
        metricDeltas: { pointerUpdates: 1 },
        payload: { name: "left", index: left, role: "primary" },
      })
      yield context.record({
        type: "variable.set",
        locationKey: keys.advanceLeft,
        payload: { name: "left", value: left, scope: "local" },
      })

      right -= 1
      pointerUpdates += 1
      yield context.record({
        type: "pointer.move",
        locationKey: keys.advanceRight,
        metricDeltas: { pointerUpdates: 1 },
        payload: { name: "right", index: right, role: "secondary" },
      })
      yield context.record({
        type: "variable.set",
        locationKey: keys.advanceRight,
        payload: { name: "right", value: right, scope: "local" },
      })
    }

    conditionEvaluations += 1
    yield context.record({
      type: "condition.evaluated",
      locationKey: keys.checkCondition,
      metricDeltas: { conditionEvaluations: 1 },
      payload: {
        left,
        right,
        holds: false,
        kind: "while-left-lt-right",
        iteration: iteration + 1,
      },
      explanation: {
        key: "reversal.condition.false",
        summary:
          left === right
            ? `Pointers met at center index ${left} (left = ${left}, right = ${right}); loop terminates.`
            : `Pointers crossed (left = ${left} > right = ${right}); loop terminates.`,
      },
    })

    if (left === right && left >= start && left <= end && !finalized.has(left)) {
      const centerSlot = slots[left]
      const centerVal = centerSlot?.kind === "occupied" ? centerSlot.element.value : 0
      finalized.add(left)
      yield context.record({
        type: "reversal.center.finalized",
        locationKey: keys.finalizeCenter,
        metricDeltas: { finalizedElements: 1 },
        payload: {
          centerIndex: left,
          value: centerVal,
        },
        explanation: {
          key: "reversal.center.finalized",
          summary: `Odd-length center element A[${left}] = ${centerVal} maps to itself (0 swaps needed).`,
        },
      })
    }
  } else {
    // Recursive in-place reversal: reverseRange(A, left, right)
    function* recurse(
      left: number,
      right: number,
      depth: number,
      parentFrameId: string | null,
    ): Generator<ExecutionEvent, void, void> {
      const frameId = createRecursionFrameId(
        "reverseRange",
        depth,
        left,
        right + 1,
        depth === 0 ? "root" : "left",
      )
      recursiveCalls += 1
      maxRecursionDepth = Math.max(maxRecursionDepth, depth + 1)

      yield context.record({
        type: "pointer.move",
        locationKey: keys.recursiveEnter,
        metricDeltas: { pointerUpdates: 1 },
        payload: { name: "left", index: left, role: "primary" },
      })
      yield context.record({
        type: "pointer.move",
        locationKey: keys.recursiveEnter,
        metricDeltas: { pointerUpdates: 1 },
        payload: { name: "right", index: right, role: "secondary" },
      })
      pointerUpdates += 2

      yield context.record({
        type: "variable.set",
        locationKey: keys.recursiveEnter,
        payload: { name: "left", value: left, scope: "local" },
      })
      yield context.record({
        type: "variable.set",
        locationKey: keys.recursiveEnter,
        payload: { name: "right", value: right, scope: "local" },
      })

      const logicalValues = slotsToLogicalArray(slots, logicalLength)
      yield context.record({
        type: "recursion.entered",
        locationKey: keys.recursiveEnter,
        payload: {
          frameId,
          parentId: parentFrameId,
          depth,
          functionName: "reverseRange",
          lo: left,
          hi: right + 1,
          values:
            left <= right ? logicalValues.slice(left, right + 1) : [],
          side: depth === 0 ? "root" : "left",
        },
        explanation: {
          key: "reversal.recursive.enter",
          summary: `Enter reverseRange(left=${left}, right=${right}) at depth ${depth + 1}.`,
        },
      })

      yield context.record({
        type: "function.call",
        locationKey: keys.recursiveEnter,
        payload: {
          frameId,
          parentFrameId,
          functionName: "reverseRange",
          left,
          right,
          depth: depth + 1,
        },
      })

      conditionEvaluations += 1
      if (left >= right) {
        yield context.record({
          type: "condition.evaluated",
          locationKey: keys.recursiveBaseCase,
          metricDeltas: { conditionEvaluations: 1 },
          payload: {
            left,
            right,
            holds: false,
            kind: "base-case-ge",
          },
        })

        if (
          left === right &&
          left >= start &&
          left <= end &&
          !finalized.has(left)
        ) {
          const centerSlot = slots[left]
          const centerVal =
            centerSlot?.kind === "occupied" ? centerSlot.element.value : 0
          finalized.add(left)
          yield context.record({
            type: "reversal.center.finalized",
            locationKey: keys.recursiveBaseCase,
            metricDeltas: { finalizedElements: 1 },
            payload: {
              centerIndex: left,
              value: centerVal,
            },
            explanation: {
              key: "reversal.center.finalized",
              summary: `Base case left == right == ${left}: center element ${centerVal} stays fixed.`,
            },
          })
        }

        yield context.record({
          type: "recursion.base_case",
          locationKey: keys.recursiveBaseCase,
          payload: {
            frameId,
            lo: left,
            hi: right + 1,
          },
          explanation: {
            key: "reversal.recursive.base-case",
            summary:
              left === right
                ? `Base case reached (left = ${left} == right = ${right}): single center element.`
                : `Base case reached (left = ${left} > right = ${right}): empty inner span.`,
          },
        })
        yield context.record({
          type: "function.base-case",
          locationKey: keys.recursiveBaseCase,
          payload: {
            frameId,
            left,
            right,
            depth: depth + 1,
            reason:
              left === right
                ? "Single center element requires 0 swaps."
                : "Pointers crossed (left > right).",
          },
        })

        const snapAfterBase = slotsToLogicalArray(slots, logicalLength)
        yield context.record({
          type: "recursion.returned",
          locationKey: keys.recursiveReturn,
          metricDeltas: { recursiveReturns: 1 },
          payload: {
            frameId,
            parentId: parentFrameId,
            lo: left,
            hi: right + 1,
            depth,
            sortedValues:
              left <= right ? snapAfterBase.slice(left, right + 1) : [],
          },
          explanation: {
            key: "reversal.recursive.return",
            summary: `Return from base case reverseRange(${left}, ${right}).`,
          },
        })
        return
      }

      yield context.record({
        type: "condition.evaluated",
        locationKey: keys.recursiveBaseCase,
        metricDeltas: { conditionEvaluations: 1 },
        payload: {
          left,
          right,
          holds: true,
          kind: "base-case-ge",
        },
        explanation: {
          key: "reversal.condition.true",
          summary: `left (${left}) < right (${right}), swap outer pair then recurse inward.`,
        },
      })

      const stepRes = yield* swapSlotsWithTrace({
        slots,
        left,
        right,
        context,
        swapNumber: swaps + 1,
        totalSwaps: expectedSwaps,
        locationKeys: keys,
      })
      swaps += 1
      reads += stepRes.reads
      writes += stepRes.writes
      tempAssignments += stepRes.tempAssignments

      finalized.add(left)
      finalized.add(right)
      yield context.record({
        type: "range.finalized",
        locationKey: keys.complete,
        metricDeltas: { finalizedElements: 2 },
        payload: {
          leftIndex: left,
          rightIndex: right,
          rangeStart: start,
          rangeEnd: end,
          finalizedIndices: Array.from(finalized).sort((a, b) => a - b),
        },
      })

      yield context.record({
        type: "recursion.child_started",
        locationKey: keys.recursiveCall,
        payload: {
          parentId: frameId,
          childId: createRecursionFrameId(
            "reverseRange",
            depth + 1,
            left + 1,
            right,
            "left",
          ),
          branch: "left",
          lo: left + 1,
          hi: right,
        },
      })

      yield* recurse(left + 1, right - 1, depth + 1, frameId)

      yield context.record({
        type: "recursion.child_completed",
        locationKey: keys.recursiveReturn,
        payload: {
          parentId: frameId,
          childId: createRecursionFrameId(
            "reverseRange",
            depth + 1,
            left + 1,
            right,
            "left",
          ),
          branch: "left",
          lo: left + 1,
          hi: right,
        },
      })

      const updatedSnap = slotsToLogicalArray(slots, logicalLength)
      yield context.record({
        type: "recursion.returned",
        locationKey: keys.recursiveReturn,
        metricDeltas: { recursiveReturns: 1 },
        payload: {
          frameId,
          parentId: parentFrameId,
          lo: left,
          hi: right + 1,
          depth,
          sortedValues: updatedSnap.slice(left, right + 1),
        },
        explanation: {
          key: "reversal.recursive.return",
          summary: `Unwind reverseRange(left=${left}, right=${right}) with [${left}..${right}] reversed.`,
        },
      })
    }

    yield* recurse(start, end, 0, null)
  }

  return {
    start,
    end,
    spanLength,
    swaps,
    reads,
    writes,
    tempAssignments,
    conditionEvaluations,
    pointerUpdates,
    finalizedIndices: Array.from(finalized).sort((a, b) => a - b),
    recursiveCalls,
    maxRecursionDepth,
  }
}
