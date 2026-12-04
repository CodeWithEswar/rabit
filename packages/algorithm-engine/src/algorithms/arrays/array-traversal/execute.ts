import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { TraversalAccumulator } from "../../../structures/arrays/array-traversal-state"
import { computeReferenceTraversalResult } from "./accumulators"
import { explainTraversalStart } from "./explanations"
import {
  ARRAY_TRAVERSAL_INPUT_LIMITS,
  arrayTraversalInputSchema,
  type ArrayTraversalInput,
} from "./schema"
import { computeTraversalSchedule } from "./traversal-schedule"

export function* executeArrayTraversal(
  rawInput: ArrayTraversalInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const parsed = arrayTraversalInputSchema.parse(rawInput)
  const values = [...parsed.values]
  const n = values.length
  const direction = parsed.direction
  const stride = parsed.stride
  const operation = parsed.operation
  const target = parsed.target ?? ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
  const schedule = computeTraversalSchedule(n, direction, stride)
  const scheduled = schedule.scheduledIndices

  yield context.record({
    type: "execution.started",
    locationKey: "signature",
    payload: {
      inputSummary: `[${values.join(", ")}], dir=${direction}, stride=${stride}, op=${operation}${operation === "count-matching" ? `, target=${target}` : ""}`,
      elementCount: n,
    },
    explanation: {
      key: "execution.started",
      summary: explainTraversalStart(n, direction, stride, operation),
    },
  })

  yield context.record({
    type: "traversal.initialized",
    locationKey: "init_accumulator",
    payload: {
      direction,
      stride,
      operation,
      ...(operation === "count-matching" ? { target } : {}),
      elementCount: n,
      scheduledIndices: scheduled,
      skippedIndices: schedule.skippedIndices,
    },
  })

  // Explicit accumulator initialization for non-min/max operations (or empty min/max)
  let sum = 0
  let count = 0
  let minimum: number | null = null
  let minIndex: number | null = null
  let maximum: number | null = null
  let maxIndex: number | null = null
  let matchCount = 0
  const matchingIndices: number[] = []

  if (operation === "sum") {
    const acc: TraversalAccumulator = { operation: "sum", sum: 0, additions: 0 }
    yield context.record({
      type: "accumulator.initialized",
      locationKey: "init_accumulator",
      metricDeltas: { accumulatorAssignments: 1 },
      payload: {
        operation,
        accumulator: acc,
        formula: "sum = 0",
        detail: "Initialized running sum = 0.",
      },
    })
  } else if (operation === "count") {
    const acc: TraversalAccumulator = { operation: "count", count: 0 }
    yield context.record({
      type: "accumulator.initialized",
      locationKey: "init_accumulator",
      metricDeltas: { accumulatorAssignments: 1 },
      payload: {
        operation,
        accumulator: acc,
        formula: "count = 0",
        detail: "Initialized visited counter = 0.",
      },
    })
  } else if (operation === "average") {
    const acc: TraversalAccumulator = {
      operation: "average",
      sum: 0,
      count: 0,
      average: null,
      additions: 0,
      divided: false,
    }
    yield context.record({
      type: "accumulator.initialized",
      locationKey: "init_accumulator",
      metricDeltas: { accumulatorAssignments: 1 },
      payload: {
        operation,
        accumulator: acc,
        formula: "sum = 0, count = 0",
        detail: "Initialized running sum = 0 and count = 0 for average calculation.",
      },
    })
  } else if (operation === "count-matching") {
    const acc: TraversalAccumulator = {
      operation: "count-matching",
      target,
      matchCount: 0,
      matchingIndices: [],
    }
    yield context.record({
      type: "accumulator.initialized",
      locationKey: "init_accumulator",
      metricDeltas: { accumulatorAssignments: 1 },
      payload: {
        operation,
        accumulator: acc,
        formula: `matches = 0 (target = ${target})`,
        detail: `Initialized match counter = 0 looking for target ${target}.`,
      },
    })
  } else if ((operation === "min" || operation === "max") && n === 0) {
    const acc: TraversalAccumulator =
      operation === "min"
        ? { operation: "min", minimum: null, minIndex: null, candidateCount: 0 }
        : { operation: "max", maximum: null, maxIndex: null, candidateCount: 0 }
    yield context.record({
      type: "accumulator.initialized",
      locationKey: "init_accumulator",
      payload: {
        operation,
        accumulator: acc,
        formula: `${operation} = null`,
        detail: `Empty traversal: ${operation} remains null.`,
      },
    })
  }

  for (let visitOrder = 0; visitOrder < scheduled.length; visitOrder++) {
    const i = scheduled[visitOrder]!
    const val = values[i]!

    // 1. Move pointer to valid index
    yield context.record({
      type: "pointer.move",
      locationKey: visitOrder === 0 ? "loop_cond" : "advance_index",
      metricDeltas: { pointerAdvances: 1 },
      payload: {
        name: "i",
        index: i,
        role: "primary",
      },
      explanation: {
        key: "pointer.move",
        summary: `Advance pointer i -> [${i}] (${direction}, stride ${stride}).`,
      },
    })

    // 2. Read current element (marks visited once)
    yield context.record({
      type: "element.read",
      locationKey: "read_element",
      metricDeltas: { reads: 1, visitedElements: 1 },
      payload: {
        index: i,
        value: val,
      },
      explanation: {
        key: "element.read",
        summary: `Read A[${i}] = ${val}.`,
      },
    })

    // 3 & 4. Perform operation & update accumulator
    if (operation === "sum") {
      const prevSum = sum
      sum = prevSum + val
      const acc: TraversalAccumulator = {
        operation: "sum",
        sum,
        additions: visitOrder + 1,
      }
      yield context.record({
        type: "accumulator.updated",
        locationKey: "update_accumulator",
        metricDeltas: { accumulatorAdditions: 1, accumulatorAssignments: 1 },
        payload: {
          operation,
          index: i,
          value: val,
          accumulator: acc,
          label: "Running sum updated",
          formula: `sum = ${prevSum} + (${val}) = ${sum}`,
          detail: `Added A[${i}] = ${val} to ${prevSum}; sum = ${sum}.`,
          previousValue: String(prevSum),
          currentValue: String(val),
          nextValue: String(sum),
        },
      })
    } else if (operation === "count") {
      const prevCount = count
      count = prevCount + 1
      const acc: TraversalAccumulator = { operation: "count", count }
      yield context.record({
        type: "accumulator.updated",
        locationKey: "update_accumulator",
        metricDeltas: { countIncrements: 1, accumulatorAssignments: 1 },
        payload: {
          operation,
          index: i,
          value: val,
          accumulator: acc,
          label: "Visited count incremented",
          formula: `count = ${prevCount} + 1 = ${count}`,
          detail: `Incremented visited count from ${prevCount} to ${count}.`,
          previousValue: String(prevCount),
          currentValue: String(val),
          nextValue: String(count),
        },
      })
    } else if (operation === "min") {
      if (minimum === null || minIndex === null) {
        minimum = val
        minIndex = i
        const acc: TraversalAccumulator = {
          operation: "min",
          minimum,
          minIndex,
          candidateCount: 1,
        }
        yield context.record({
          type: "accumulator.initialized",
          locationKey: "update_accumulator",
          metricDeltas: { accumulatorAssignments: 1 },
          payload: {
            operation,
            accumulator: acc,
            formula: `minimum = A[${i}] = ${minimum}`,
            detail: `Seeded minimum from first visited element A[${i}] = ${minimum} (0 comparisons).`,
          },
        })
      } else {
        const outcome = val < minimum ? "lt" : val > minimum ? "gt" : "eq"
        yield context.record({
          type: "element.compare",
          locationKey: "compare_element",
          metricDeltas: { comparisons: 1 },
          payload: {
            leftIndex: i,
            rightIndex: minIndex,
            leftValue: val,
            rightValue: minimum,
            outcome,
          },
          explanation: {
            key: "element.compare",
            summary: `Compare A[${i}] (${val}) < minimum (${minimum}) -> ${val < minimum ? "True" : "False"}.`,
          },
        })
        if (val < minimum) {
          const prevMin = minimum
          minimum = val
          minIndex = i
          const acc: TraversalAccumulator = {
            operation: "min",
            minimum,
            minIndex,
            candidateCount: visitOrder + 1,
          }
          yield context.record({
            type: "accumulator.updated",
            locationKey: "update_accumulator",
            metricDeltas: { accumulatorAssignments: 1 },
            payload: {
              operation,
              index: i,
              value: val,
              accumulator: acc,
              label: "New minimum candidate",
              formula: `${val} < ${prevMin} -> True; minimum = ${minimum} (@${minIndex})`,
              detail: `Updated minimum from ${prevMin} to ${minimum} at index ${minIndex}.`,
              previousValue: String(prevMin),
              currentValue: String(val),
              nextValue: String(minimum),
            },
          })
        } else {
          const acc: TraversalAccumulator = {
            operation: "min",
            minimum,
            minIndex,
            candidateCount: visitOrder + 1,
          }
          yield context.record({
            type: "accumulator.updated",
            locationKey: "compare_element",
            payload: {
              operation,
              index: i,
              value: val,
              accumulator: acc,
              label: "Minimum unchanged",
              formula: `${val} < ${minimum} -> False`,
              detail: `Minimum remains ${minimum} (@${minIndex}).`,
              previousValue: String(minimum),
              currentValue: String(val),
              nextValue: String(minimum),
            },
          })
        }
      }
    } else if (operation === "max") {
      if (maximum === null || maxIndex === null) {
        maximum = val
        maxIndex = i
        const acc: TraversalAccumulator = {
          operation: "max",
          maximum,
          maxIndex,
          candidateCount: 1,
        }
        yield context.record({
          type: "accumulator.initialized",
          locationKey: "update_accumulator",
          metricDeltas: { accumulatorAssignments: 1 },
          payload: {
            operation,
            accumulator: acc,
            formula: `maximum = A[${i}] = ${maximum}`,
            detail: `Seeded maximum from first visited element A[${i}] = ${maximum} (0 comparisons).`,
          },
        })
      } else {
        const outcome = val < maximum ? "lt" : val > maximum ? "gt" : "eq"
        yield context.record({
          type: "element.compare",
          locationKey: "compare_element",
          metricDeltas: { comparisons: 1 },
          payload: {
            leftIndex: i,
            rightIndex: maxIndex,
            leftValue: val,
            rightValue: maximum,
            outcome,
          },
          explanation: {
            key: "element.compare",
            summary: `Compare A[${i}] (${val}) > maximum (${maximum}) -> ${val > maximum ? "True" : "False"}.`,
          },
        })
        if (val > maximum) {
          const prevMax = maximum
          maximum = val
          maxIndex = i
          const acc: TraversalAccumulator = {
            operation: "max",
            maximum,
            maxIndex,
            candidateCount: visitOrder + 1,
          }
          yield context.record({
            type: "accumulator.updated",
            locationKey: "update_accumulator",
            metricDeltas: { accumulatorAssignments: 1 },
            payload: {
              operation,
              index: i,
              value: val,
              accumulator: acc,
              label: "New maximum candidate",
              formula: `${val} > ${prevMax} -> True; maximum = ${maximum} (@${maxIndex})`,
              detail: `Updated maximum from ${prevMax} to ${maximum} at index ${maxIndex}.`,
              previousValue: String(prevMax),
              currentValue: String(maximum),
              nextValue: String(maximum),
            },
          })
        } else {
          const acc: TraversalAccumulator = {
            operation: "max",
            maximum,
            maxIndex,
            candidateCount: visitOrder + 1,
          }
          yield context.record({
            type: "accumulator.updated",
            locationKey: "compare_element",
            payload: {
              operation,
              index: i,
              value: val,
              accumulator: acc,
              label: "Maximum unchanged",
              formula: `${val} > ${maximum} -> False`,
              detail: `Maximum remains ${maximum} (@${maxIndex}).`,
              previousValue: String(maximum),
              currentValue: String(val),
              nextValue: String(maximum),
            },
          })
        }
      }
    } else if (operation === "average") {
      const prevSum = sum
      sum = prevSum + val
      count += 1
      const acc: TraversalAccumulator = {
        operation: "average",
        sum,
        count,
        average: null,
        additions: visitOrder + 1,
        divided: false,
      }
      yield context.record({
        type: "accumulator.updated",
        locationKey: "update_accumulator",
        metricDeltas: {
          accumulatorAdditions: 1,
          countIncrements: 1,
          accumulatorAssignments: 1,
        },
        payload: {
          operation,
          index: i,
          value: val,
          accumulator: acc,
          label: "Running sum & count updated",
          formula: `sum = ${prevSum} + (${val}) = ${sum}, count = ${count}`,
          detail: `Running sum = ${sum}, processed count = ${count}; final average pending.`,
          previousValue: String(prevSum),
          currentValue: String(val),
          nextValue: `${sum} / ${count}`,
        },
      })
    } else if (operation === "count-matching") {
      const matched = val === target
      yield context.record({
        type: "element.compare",
        locationKey: "compare_element",
        metricDeltas: { comparisons: 1 },
        payload: {
          leftIndex: i,
          rightIndex: -1,
          leftValue: val,
          rightValue: target,
          outcome: val < target ? "lt" : val > target ? "gt" : "eq",
        },
        explanation: {
          key: "element.compare",
          summary: `Compare A[${i}] (${val}) == target (${target}) -> ${matched ? "True" : "False"}.`,
        },
      })
      if (matched) {
        matchCount += 1
        matchingIndices.push(i)
        const acc: TraversalAccumulator = {
          operation: "count-matching",
          target,
          matchCount,
          matchingIndices: [...matchingIndices],
        }
        yield context.record({
          type: "accumulator.updated",
          locationKey: "update_accumulator",
          metricDeltas: {
            countIncrements: 1,
            accumulatorAssignments: 1,
            matchesFound: 1,
          },
          payload: {
            operation,
            index: i,
            value: val,
            accumulator: acc,
            label: "Matching element recorded",
            formula: `${val} == ${target} -> True; matchCount = ${matchCount}`,
            detail: `A[${i}] = ${val} matches target ${target}; matchCount = ${matchCount}.`,
            previousValue: String(matchCount - 1),
            currentValue: String(val),
            nextValue: String(matchCount),
          },
        })
      }
    }

    // 5. Mark element processing complete
    yield context.record({
      type: "traversal.element.completed",
      locationKey: "advance_index",
      payload: {
        index: i,
        value: val,
        visitedCount: visitOrder + 1,
        scheduledTotal: scheduled.length,
      },
    })
  }

  // Final average division strictly once when count > 0
  if (operation === "average" && count > 0) {
    const avg = sum / count
    const acc: TraversalAccumulator = {
      operation: "average",
      sum,
      count,
      average: avg,
      additions: count,
      divided: true,
    }
    yield context.record({
      type: "accumulator.updated",
      locationKey: "finalize_result",
      metricDeltas: { finalDivisions: 1, accumulatorAssignments: 1 },
      payload: {
        operation,
        index: scheduled[scheduled.length - 1] ?? 0,
        value: sum,
        accumulator: acc,
        label: "Final average computed",
        formula: `average = ${sum} / ${count} = ${avg}`,
        detail: `Computed final average = ${sum} / ${count} = ${avg}.`,
        previousValue: `${sum} / ${count}`,
        currentValue: String(count),
        nextValue: String(avg),
      },
    })
  }

  const finalResult = computeReferenceTraversalResult(
    values,
    direction,
    stride,
    operation,
    target,
  )

  yield context.record({
    type: "traversal.result",
    locationKey: "finalize_result",
    payload: {
      direction,
      stride,
      operation,
      result: finalResult,
      inputUnchanged: true,
    },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "finalize_result",
    payload: {
      summary: `Completed ${direction} array traversal (${operation}, stride ${stride}) across ${scheduled.length} visited element(s). Input array unchanged.`,
      completedIndices: scheduled,
    },
  })
}
