import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  TwoPointerMode,
  TwoPointerOperationDetail,
  TwoPointerPositions,
  TwoPointersMetrics,
  TwoPointersResultSummary,
} from "../../../structures/arrays/two-pointers-state"
import { buildTwoPointersInvariant } from "./invariants"
import { isSortedAscending, type TwoPointersInput } from "./schema"

export function sortWithOriginalIndices(values: readonly number[]): {
  sortedValues: number[]
  originalIndices: number[]
  preprocessingOps: number
  didSort: boolean
} {
  const check = isSortedAscending(values)
  if (check.sorted) {
    return {
      sortedValues: [...values],
      originalIndices: values.map((_, idx) => idx),
      preprocessingOps: 0,
      didSort: false,
    }
  }
  const indexed = values.map((value, index) => ({ value, index }))
  let preprocessingOps = 0
  indexed.sort((a, b) => {
    preprocessingOps += 1
    return a.value - b.value
  })
  return {
    sortedValues: indexed.map((entry) => entry.value),
    originalIndices: indexed.map((entry) => entry.index),
    preprocessingOps,
    didSort: true,
  }
}

export function* emitTwoPointersInit(params: {
  context: ExecutionContextInterface<ExecutionEvent>
  parsed: TwoPointersInput
  locationKey?: string
  pointers?: Partial<TwoPointerPositions>
  detail?: TwoPointerOperationDetail
}): Generator<ExecutionEvent, void, void> {
  const { context, parsed, pointers = {}, locationKey = "tp.init" } = params
  const summaryCount =
    parsed.mode === "palindrome"
      ? Array.from(parsed.textInput).length
      : parsed.mode === "cycle-detection"
        ? parsed.nextIndices.length
        : parsed.values.length

  yield context.record({
    type: "execution.started",
    locationKey,
    payload: {
      inputSummary: `mode=${parsed.mode} | n=${summaryCount}`,
      elementCount: summaryCount,
    },
    explanation: {
      key: "execution.started",
      summary: `Initialized Two Pointers (${parsed.mode}) with ${summaryCount} elements.`,
    },
  })

  const detail = params.detail ?? {
    title: `Initialize ${parsed.mode}`,
    formula: `n = ${summaryCount}`,
    detail: `Configured Two Pointers engine in ${parsed.mode} mode.`,
    decision: "initialize",
  }

  yield context.record({
    type: "tp.initialized",
    locationKey,
    payload: {
      mode: parsed.mode,
      values: parsed.values,
      arrayB: parsed.arrayB,
      textInput: parsed.textInput,
      nextIndices: parsed.nextIndices,
      cycleStartIndex: parsed.cycleStartIndex,
      target: parsed.target,
      removeTargetValue: parsed.removeTargetValue,
      mergeDirection: parsed.mergeDirection,
      intersectionMode: parsed.intersectionMode,
      reversalStrategy: parsed.reversalStrategy,
      palindromeNormalize: parsed.palindromeNormalize,
      findAllMatches: parsed.findAllMatches,
      uniqueTriplets: parsed.uniqueTriplets,
      pointers,
      invariant: buildTwoPointersInvariant({
        mode: parsed.mode,
        pointers,
      }),
      detail,
    },
    explanation: {
      key: "tp.initialized",
      summary: detail.detail,
    },
  })
}

export function* emitExplicitSortPreprocessingIfNeeded(params: {
  context: ExecutionContextInterface<ExecutionEvent>
  mode: TwoPointerMode
  values: readonly number[]
  sortAndSearch: boolean
  pointers?: Partial<TwoPointerPositions>
}): Generator<
  ExecutionEvent,
  { sortedValues: number[]; originalIndices: number[]; preprocessingOps: number; didSort: boolean },
  void
> {
  const { context, mode, values, sortAndSearch, pointers = {} } = params
  if (!sortAndSearch) {
    return {
      sortedValues: [...values],
      originalIndices: values.map((_, i) => i),
      preprocessingOps: 0,
      didSort: false,
    }
  }
  const sorted = sortWithOriginalIndices(values)
  if (!sorted.didSort) {
    return sorted
  }
  const detail: TwoPointerOperationDetail = {
    title: "Explicit sort preprocessing",
    formula: `sort(A) -> [${sorted.sortedValues.join(", ")}]`,
    detail: `Sorted input explicitly in ${sorted.preprocessingOps} preprocessing comparisons while preserving original index map [${sorted.originalIndices.join(", ")}].`,
    decision: "sort-preprocess",
  }
  yield context.record({
    type: "tp.preprocessed",
    locationKey: "tp.preprocess",
    metricDeltas: {
      comparisons: sorted.preprocessingOps,
    },
    payload: {
      values: sorted.sortedValues,
      originalIndices: sorted.originalIndices,
      sortedByPreprocessing: true,
      preprocessingOps: sorted.preprocessingOps,
      pointers,
      invariant: buildTwoPointersInvariant({ mode, pointers }),
      detail,
    },
    explanation: {
      key: "tp.preprocessed",
      summary: detail.detail,
    },
  })
  return sorted
}

export function* emitTwoPointersResult(params: {
  context: ExecutionContextInterface<ExecutionEvent>
  mode: TwoPointerMode
  locationKey?: string
  result: TwoPointersResultSummary
  finalValues?: readonly number[]
  finalOutputValues?: readonly (number | null)[]
  retainedLength?: number | null
  detail: TwoPointerOperationDetail
}): Generator<ExecutionEvent, void, void> {
  const {
    context,
    locationKey = "tp.complete",
    result,
    finalValues,
    finalOutputValues,
    retainedLength,
    detail,
  } = params

  yield context.record({
    type: "tp.result",
    locationKey,
    payload: {
      result,
      finalValues: finalValues ? [...finalValues] : undefined,
      finalOutputValues: finalOutputValues ? [...finalOutputValues] : undefined,
      retainedLength,
      detail,
    },
    explanation: {
      key: "tp.result",
      summary: result.summary,
    },
  })

  yield context.record({
    type: "execution.completed",
    locationKey,
    payload: {
      summary: result.summary,
    },
    explanation: {
      key: "execution.completed",
      summary: result.summary,
    },
  })
}

export function computeRangeIndices(start: number, end: number): number[] {
  const out: number[] = []
  for (let i = start; i <= end; i++) {
    out.push(i)
  }
  return out
}

export function emptyResultBase(mode: TwoPointerMode): TwoPointersResultSummary {
  return {
    mode,
    summary: "",
    formula: "",
    foundMatch: false,
    outputValues: [],
    foundPairs: [],
    originalMappedPairs: [],
    foundTriplets: [],
    retainedLength: null,
    isPalindrome: null,
    cycleResult: null,
    waterResult: null,
  }
}

export type PartialMetricDelta = Partial<Record<keyof TwoPointersMetrics, number>>
