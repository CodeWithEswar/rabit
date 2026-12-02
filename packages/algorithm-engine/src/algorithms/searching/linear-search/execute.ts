import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { explainComparisonOutcome, explainFinalResult, explainSearchStart } from "./explanations"
import { LINEAR_SEARCH_INPUT_LIMITS, linearSearchInputSchema, type LinearSearchInput } from "./schema"
import { normalizeLinearSearchMode } from "./search-modes"

export function* executeLinearSearch(
  rawInput: LinearSearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const parsed = linearSearchInputSchema.parse(rawInput)
  const values = [...parsed.values]
  const target = parsed.target ?? LINEAR_SEARCH_INPUT_LIMITS.defaultTarget
  const mode = normalizeLinearSearchMode(
    variant && variant !== "first"
      ? variant
      : (rawInput?.mode ?? variant ?? parsed.mode),
  )
  const n = values.length

  yield context.record({
    type: "execution.started",
    locationKey: "signature",
    payload: {
      inputSummary: `[${values.join(", ")}], target=${target}, mode=${mode}`,
      elementCount: n,
    },
    explanation: {
      key: "execution.started",
      summary: explainSearchStart(target, mode, n),
    },
  })

  yield context.record({
    type: "search.started",
    locationKey: "signature",
    payload: {
      target,
      mode,
      elementCount: n,
    },
    explanation: {
      key: "search.started",
      summary: explainSearchStart(target, mode, n),
    },
  })

  if (n === 0) {
    yield context.record({
      type: "search.range_exhausted",
      locationKey: "return_not_found",
      payload: {
        mode,
        visitedCount: 0,
        matchCount: 0,
      },
    })

    const emptyResult =
      mode === "all"
        ? { mode: "all" as const, found: false, indices: [] as number[] }
        : { mode, found: false, index: -1 }

    yield context.record({
      type: "search.result_returned",
      locationKey: "return_not_found",
      payload: {
        mode,
        target,
        result: emptyResult,
        comparisons: 0,
      },
    })

    yield context.record({
      type: "execution.completed",
      locationKey: "return_not_found",
      payload: {
        completedIndices: [],
        summary: explainFinalResult(emptyResult, target, 0),
      },
      explanation: {
        key: "execution.completed",
        summary: explainFinalResult(emptyResult, target, 0),
      },
    })
    return
  }

  let comparisons = 0
  let lastMatch: number | null = null
  const matches: number[] = []

  for (let i = 0; i < n; i++) {
    context.checkCancelled()

    yield context.record({
      type: "pointer.move",
      locationKey: "loop_start",
      metricDeltas: { iterations: 1 },
      payload: {
        name: "i",
        index: i,
        role: "primary",
      },
      explanation: {
        key: "pointer.move",
        summary:
          i === 0
            ? `Initialize search pointer i = 0.`
            : `Advance pointer i from ${i - 1} to ${i}.`,
      },
    })

    const value = values[i]!

    yield context.record({
      type: "search.element_visited",
      locationKey: "read_element",
      metricDeltas: { reads: 1, visitedElements: 1 },
      payload: {
        index: i,
        value,
        target,
        mode,
      },
    })

    comparisons += 1
    const matched = value === target

    if (!matched) {
      yield context.record({
        type: "search.element_rejected",
        locationKey: "compare_target",
        metricDeltas: { comparisons: 1, rejectedElements: 1 },
        payload: {
          index: i,
          value,
          target,
          mode,
        },
        explanation: {
          key: "search.element_rejected",
          summary: explainComparisonOutcome({
            index: i,
            value,
            target,
            matched: false,
            mode,
          }),
        },
      })
      continue
    }

    yield context.record({
      type: "search.match_found",
      locationKey: "compare_target",
      metricDeltas: { comparisons: 1, matchesFound: 1 },
      payload: {
        index: i,
        value,
        target,
        mode,
      },
      explanation: {
        key: "search.match_found",
        summary: explainComparisonOutcome({
          index: i,
          value,
          target,
          matched: true,
          mode,
        }),
      },
    })

    matches.push(i)

    if (mode === "first") {
      yield context.record({
        type: "search.match_recorded",
        locationKey: "return_match",
        metricDeltas: { resultWrites: 1 },
        payload: {
          index: i,
          value,
          indices: [i],
        },
      })

      yield context.record({
        type: "search.early_exit",
        locationKey: "return_match",
        metricDeltas: { earlyExit: 1 },
        payload: {
          matchedIndex: i,
          value,
          comparisons,
        },
      })

      const firstResult = { mode: "first" as const, found: true, index: i }

      yield context.record({
        type: "search.result_returned",
        locationKey: "return_match",
        payload: {
          mode: "first",
          target,
          result: firstResult,
          comparisons,
        },
      })

      yield context.record({
        type: "execution.completed",
        locationKey: "return_match",
        payload: {
          completedIndices: [i],
          summary: explainFinalResult(firstResult, target, comparisons),
        },
        explanation: {
          key: "execution.completed",
          summary: explainFinalResult(firstResult, target, comparisons),
        },
      })
      return
    }

    if (mode === "last") {
      const prev = lastMatch
      lastMatch = i
      yield context.record({
        type: "search.latest_match_updated",
        locationKey: "update_latest",
        metricDeltas: { resultWrites: 1 },
        payload: {
          index: i,
          value,
          previousMatchIndex: prev,
        },
      })
      continue
    }

    // All-occurrence mode: append matching index and allocate 1 output slot unit
    yield context.record({
      type: "search.match_recorded",
      locationKey: "append_match",
      metricDeltas: { resultWrites: 1, auxiliaryStorageUnits: 1 },
      payload: {
        index: i,
        value,
        indices: [...matches],
      },
    })
  }

  yield context.record({
    type: "search.range_exhausted",
    locationKey: "range_exhausted",
    payload: {
      mode,
      visitedCount: n,
      matchCount: matches.length,
    },
  })

  const finalResult =
    mode === "all"
      ? { mode: "all" as const, found: matches.length > 0, indices: [...matches] }
      : {
          mode,
          found: lastMatch !== null,
          index: lastMatch ?? -1,
        }

  const finalLocKey = finalResult.found ? "return_match" : "return_not_found"

  yield context.record({
    type: "search.result_returned",
    locationKey: finalLocKey,
    payload: {
      mode,
      target,
      result: finalResult,
      comparisons,
    },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: finalLocKey,
    payload: {
      completedIndices: [...matches],
      summary: explainFinalResult(finalResult, target, comparisons),
    },
    explanation: {
      key: "execution.completed",
      summary: explainFinalResult(finalResult, target, comparisons),
    },
  })
}
