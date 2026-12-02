import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  runInsertionBoundSearch,
  runOccurrenceBoundarySearch,
} from "./boundary-search"
import { explainBinarySearchStart } from "./explanations"
import { runStandardIterativeBinarySearch } from "./iterative"
import { runRecursiveBinarySearch } from "./recursive"
import {
  BINARY_SEARCH_INPUT_LIMITS,
  binarySearchInputSchema,
  type BinarySearchInput,
} from "./schema"
import {
  normalizeBinarySearchImplementation,
  normalizeBinarySearchMode,
  type BinarySearchResult,
} from "./search-modes"

export function* executeBinarySearch(
  rawInput: BinarySearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const requestedMode = normalizeBinarySearchMode(
    variant && variant !== "standard"
      ? variant
      : (rawInput?.mode ?? variant),
  )
  const requestedImpl = normalizeBinarySearchImplementation(
    rawInput?.implementation ??
      (variant === "standard-recursive" ? "recursive" : undefined),
  )

  const parsed = binarySearchInputSchema.parse({
    ...rawInput,
    mode: requestedMode,
    implementation: requestedImpl,
  })

  const values = [...parsed.values]
  const target = parsed.target ?? BINARY_SEARCH_INPUT_LIMITS.defaultTarget
  const mode = parsed.mode
  const implementation = parsed.implementation
  const n = values.length

  yield context.record({
    type: "execution.started",
    locationKey: "signature",
    payload: {
      inputSummary: `[${values.join(", ")}], target=${target}, mode=${mode}, impl=${implementation}`,
      elementCount: n,
    },
    explanation: {
      key: "execution.started",
      summary: explainBinarySearchStart(target, mode, implementation, n),
    },
  })

  yield context.record({
    type: "search.started",
    locationKey: "signature",
    payload: {
      target,
      mode,
      elementCount: n,
      implementation,
    },
    explanation: {
      key: "search.started",
      summary: explainBinarySearchStart(target, mode, implementation, n),
    },
  })

  if (mode === "lower-bound" || mode === "upper-bound") {
    const out = yield* runInsertionBoundSearch(values, target, mode, context)
    const result: BinarySearchResult = {
      mode,
      insertionIndex: out.insertionIndex,
    }
    yield context.record({
      type: "search.result_returned",
      locationKey: "return_low",
      payload: {
        mode,
        target,
        result,
        comparisons: out.comparisons,
      },
    })
    yield context.record({
      type: "execution.completed",
      locationKey: "return_low",
      payload: {
        summary: `${mode} insertion index ${out.insertionIndex} for target ${target}.`,
        completedIndices:
          out.insertionIndex >= 0 && out.insertionIndex < n
            ? [out.insertionIndex]
            : [],
      },
    })
    return
  }

  if (mode === "all") {
    yield context.record({
      type: "search.boundary_phase_started",
      locationKey: "phase_first",
      payload: {
        phase: "first",
        label: "Phase 1: Locate leftmost matching index (first occurrence)",
      },
    })

    const firstOut = yield* runOccurrenceBoundarySearch(
      values,
      target,
      "first",
      context,
      "first",
    )

    yield context.record({
      type: "search.boundary_phase_completed",
      locationKey: "phase_first",
      payload: {
        phase: "first",
        boundaryIndex: firstOut.index,
        probes: firstOut.probes,
      },
    })

    if (firstOut.index === -1) {
      const emptyRes: BinarySearchResult = {
        mode: "all",
        found: false,
        indices: [],
        firstIndex: -1,
        lastIndex: -1,
      }
      yield context.record({
        type: "search.result_returned",
        locationKey: "return_empty",
        payload: {
          mode: "all",
          target,
          result: emptyRes,
          comparisons: firstOut.comparisons,
        },
      })
      yield context.record({
        type: "execution.completed",
        locationKey: "return_empty",
        payload: {
          summary: `Target ${target} absent after Phase 1; skipped Phase 2 and returned [].`,
          completedIndices: [],
        },
      })
      return
    }

    yield context.record({
      type: "search.boundary_phase_started",
      locationKey: "phase_last",
      payload: {
        phase: "last",
        label: "Phase 2: Locate rightmost matching index (last occurrence)",
      },
    })

    const lastOut = yield* runOccurrenceBoundarySearch(
      values,
      target,
      "last",
      context,
      "last",
    )

    yield context.record({
      type: "search.boundary_phase_completed",
      locationKey: "phase_last",
      payload: {
        phase: "last",
        boundaryIndex: lastOut.index,
        probes: lastOut.probes,
      },
    })

    const indices: number[] = []
    for (let i = firstOut.index; i <= lastOut.index; i++) {
      indices.push(i)
      yield context.record({
        type: "search.output_index_recorded",
        locationKey: "materialize_range",
        metricDeltas: {
          resultWrites: 1,
          outputWrites: 1,
          matchesFound: 1,
        },
        payload: {
          index: i,
          target,
          outputPosition: indices.length - 1,
        },
      })
    }

    const totalComparisons = firstOut.comparisons + lastOut.comparisons
    const allRes: BinarySearchResult = {
      mode: "all",
      found: true,
      indices,
      firstIndex: firstOut.index,
      lastIndex: lastOut.index,
    }

    yield context.record({
      type: "search.result_returned",
      locationKey: "return_all",
      payload: {
        mode: "all",
        target,
        result: allRes,
        comparisons: totalComparisons,
      },
    })
    yield context.record({
      type: "execution.completed",
      locationKey: "return_all",
      payload: {
        summary: `All-occurrence range [${firstOut.index}..${lastOut.index}] (${indices.length} match(es)) found across ${firstOut.probes + lastOut.probes} probes.`,
        completedIndices: indices,
      },
    })
    return
  }

  if (mode === "first" || mode === "last") {
    const out = yield* runOccurrenceBoundarySearch(values, target, mode, context)
    const found = out.index !== -1
    const result: BinarySearchResult = {
      mode,
      found,
      index: out.index,
    }
    yield context.record({
      type: "search.result_returned",
      locationKey: "return_result",
      metricDeltas: { resultWrites: 1 },
      payload: {
        mode,
        target,
        result,
        comparisons: out.comparisons,
      },
    })
    yield context.record({
      type: "execution.completed",
      locationKey: "return_result",
      payload: {
        summary: found
          ? `${mode} occurrence of ${target} confirmed at index ${out.index}.`
          : `Target ${target} not found (-1).`,
        completedIndices: found ? [out.index] : [],
      },
    })
    return
  }

  // Standard search (iterative or recursive)
  const stdOut =
    implementation === "recursive"
      ? yield* runRecursiveBinarySearch(values, target, context)
      : yield* runStandardIterativeBinarySearch(values, target, context)

  const found = stdOut.index !== -1
  const result: BinarySearchResult = {
    mode: "standard",
    found,
    index: stdOut.index,
  }
  yield context.record({
    type: "search.result_returned",
    locationKey: found ? "return_match" : "return_not_found",
    payload: {
      mode: "standard",
      target,
      result,
      comparisons: stdOut.comparisons,
    },
  })
  yield context.record({
    type: "execution.completed",
    locationKey: found ? "return_match" : "return_not_found",
    payload: {
      summary: found
        ? `Target ${target} found at index ${stdOut.index} in ${stdOut.probes} probe(s).`
        : `Target ${target} not found (-1) after ${stdOut.probes} probe(s).`,
      completedIndices: found ? [stdOut.index] : [],
    },
  })
}
