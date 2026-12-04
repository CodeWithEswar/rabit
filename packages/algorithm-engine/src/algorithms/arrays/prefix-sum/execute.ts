import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { CompletedQueryResult, CompletedRectangleResult } from "../../../structures/arrays/prefix-sum-state"
import { buildExclusivePrefixWithTrace } from "./exclusive"
import { executeFrequencyPrefixWithTrace } from "./frequency-prefix"
import { buildInclusivePrefixWithTrace } from "./inclusive"
import {
  buildMatrixPrefixWithTrace,
  executeRectangleQueryWithTrace,
} from "./matrix-prefix"
import { executeSingleRangeQueryWithTrace } from "./range-query"
import {
  computePrefixInputVersion,
  normalizePrefixMode,
  normalizePrefixRepresentation,
  normalizeSubarrayStrategy,
  prefixSumInputSchema,
  type PrefixSumInput,
} from "./schema"
import {
  executeOptimizedSubarrayCountWithTrace,
  executeQuadraticSubarrayCountWithTrace,
} from "./subarray-count"

export function* executePrefixSum(
  rawInput: PrefixSumInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, undefined> {
  const parsed = prefixSumInputSchema.parse(rawInput)
  const mode =
    variant &&
    variant !== "default" &&
    (variant !== "range-query" || rawInput.mode === undefined)
      ? normalizePrefixMode(variant)
      : parsed.mode
  const representation = normalizePrefixRepresentation(parsed.representation)
  const subarrayStrategy = normalizeSubarrayStrategy(parsed.subarrayStrategy)
  const values = [...parsed.values]
  const capacity = Math.max(values.length, parsed.capacity ?? values.length)
  const matrixInput = (parsed.matrix ?? []).map((row) => [...row])

  const inputVersion = computePrefixInputVersion({
    mode,
    representation,
    values,
    frequencyTarget: parsed.frequencyTarget,
    matrix: matrixInput,
  })

  if (mode === "matrix-prefix") {
    const rows = matrixInput.length
    const cols = rows === 0 ? 0 : (matrixInput[0]?.length ?? 0)
    const allocated = (rows + 1) * (cols + 1)
    const canReuseMatrix =
      Boolean(parsed.reusableMatrixSnapshot) &&
      parsed.reusableMatrixSnapshot!.inputVersion === inputVersion

    yield context.record({
      type: "prefix.initialized",
      locationKey: "matrix.allocate",
      metricDeltas: canReuseMatrix
        ? {}
        : {
            allocationCount: 1,
            allocatedSlotCount: allocated,
            initializationWrites: allocated,
          },
      payload: {
        mode,
        representation: "exclusive",
        subarrayStrategy,
        input: values,
        capacity,
        targetK: null,
        frequencyTarget: null,
        matrixInput,
        inputVersion,
        reusedSnapshot: canReuseMatrix,
        prefilledMatrixPrefix: canReuseMatrix
          ? parsed.reusableMatrixSnapshot!.prefix.map((r) => [...r])
          : undefined,
        allocatedSlots: canReuseMatrix ? 0 : allocated,
        initializationWrites: canReuseMatrix ? 0 : allocated,
        sentinelWrites: 0,
        initialPrefixWrites: 0,
      },
    })

    const builtMatrix = canReuseMatrix
      ? parsed.reusableMatrixSnapshot!.prefix.map((r) => [...r])
      : yield* buildMatrixPrefixWithTrace(matrixInput, context)

    let rectangleResult: CompletedRectangleResult | null = null
    if (parsed.rectangle && rows > 0 && cols > 0) {
      rectangleResult = yield* executeRectangleQueryWithTrace({
        matrix: matrixInput,
        prefixMatrix: builtMatrix,
        rectangle: parsed.rectangle,
        context,
      })
    }

    yield context.record({
      type: "prefix.result",
      locationKey: "matrix.query",
      payload: {
        summary: {
          mode,
          representation: "exclusive",
          inputVersion,
          builtPrefix: [],
          queryResults: [],
          totalSubarrayMatches: null,
          matrixPrefix: builtMatrix.map((r) => [...r]),
          rectangleResult,
          reusedSnapshot: canReuseMatrix,
        },
      },
    })
    return
  }

  if (mode === "subarray-sum") {
    const targetK = parsed.targetK ?? 0
    const isQuad = subarrayStrategy === "quadratic-prefix"
    const allocatedSlots = isQuad ? values.length + 1 : 0
    const sentinelWrites = isQuad ? 1 : 0

    yield context.record({
      type: "prefix.initialized",
      locationKey: isQuad ? "prefix.sentinel" : "subarray.initialize-map",
      metricDeltas: isQuad
        ? {
            allocationCount: 1,
            allocatedSlotCount: allocatedSlots,
            sentinelWrites: 1,
            writes: 1,
            prefixWrites: 1,
          }
        : {},
      payload: {
        mode,
        representation: "exclusive",
        subarrayStrategy,
        input: values,
        capacity,
        targetK,
        frequencyTarget: null,
        matrixInput: null,
        inputVersion,
        reusedSnapshot: false,
        allocatedSlots,
        initializationWrites: 0,
        sentinelWrites,
        initialPrefixWrites: sentinelWrites,
      },
    })

    if (isQuad) {
      const { count, prefix } = yield* executeQuadraticSubarrayCountWithTrace({
        values,
        targetK,
        context,
      })
      yield context.record({
        type: "prefix.result",
        locationKey: "subarray.return",
        payload: {
          summary: {
            mode,
            representation: "exclusive",
            inputVersion,
            builtPrefix: prefix,
            queryResults: [],
            totalSubarrayMatches: count,
            matrixPrefix: null,
            rectangleResult: null,
            reusedSnapshot: false,
          },
        },
      })
      return
    }

    const { count } = yield* executeOptimizedSubarrayCountWithTrace({
      values,
      targetK,
      context,
    })
    yield context.record({
      type: "prefix.result",
      locationKey: "subarray.return",
      payload: {
        summary: {
          mode,
          representation: "exclusive",
          inputVersion,
          builtPrefix: [],
          queryResults: [],
          totalSubarrayMatches: count,
          matrixPrefix: null,
          rectangleResult: null,
          reusedSnapshot: false,
        },
      },
    })
    return
  }

  if (mode === "frequency-prefix") {
    const target = parsed.frequencyTarget ?? values[0] ?? 0
    const allocatedSlots = values.length + 1
    yield context.record({
      type: "prefix.initialized",
      locationKey: "prefix.sentinel",
      metricDeltas: {
        allocationCount: 1,
        allocatedSlotCount: allocatedSlots,
        sentinelWrites: 1,
        writes: 1,
        prefixWrites: 1,
      },
      payload: {
        mode,
        representation: "exclusive",
        subarrayStrategy,
        input: values,
        capacity,
        targetK: null,
        frequencyTarget: target,
        matrixInput: null,
        inputVersion,
        reusedSnapshot: false,
        allocatedSlots,
        initializationWrites: 0,
        sentinelWrites: 1,
        initialPrefixWrites: 1,
      },
    })

    const { prefix, queryResult } = yield* executeFrequencyPrefixWithTrace({
      values,
      target,
      query: parsed.query,
      context,
    })

    yield context.record({
      type: "prefix.result",
      locationKey: "query.return",
      payload: {
        summary: {
          mode,
          representation: "exclusive",
          inputVersion,
          builtPrefix: prefix,
          queryResults: queryResult ? [queryResult] : [],
          totalSubarrayMatches: null,
          matrixPrefix: null,
          rectangleResult: null,
          reusedSnapshot: false,
        },
      },
    })
    return
  }

  // construction | range-query | multiple-queries | range-average
  const canReusePrefix =
    mode !== "construction" &&
    Boolean(parsed.reusableSnapshot) &&
    parsed.reusableSnapshot!.inputVersion === inputVersion &&
    parsed.reusableSnapshot!.representation === representation &&
    parsed.reusableSnapshot!.logicalLength === values.length

  const prefixAllocated =
    representation === "exclusive" ? values.length + 1 : values.length
  const sentinelWrites = representation === "exclusive" ? 1 : 0

  yield context.record({
    type: "prefix.initialized",
    locationKey: representation === "exclusive" ? "prefix.sentinel" : "prefix.allocate",
    metricDeltas: canReusePrefix
      ? {}
      : {
          ...(prefixAllocated > 0
            ? { allocationCount: 1, allocatedSlotCount: prefixAllocated }
            : {}),
          ...(sentinelWrites > 0
            ? { sentinelWrites: 1, writes: 1, prefixWrites: 1 }
            : {}),
        },
    payload: {
      mode,
      representation,
      subarrayStrategy,
      input: values,
      capacity,
      targetK: null,
      frequencyTarget: null,
      matrixInput: null,
      inputVersion,
      reusedSnapshot: canReusePrefix,
      prefilledPrefix: canReusePrefix
        ? [...parsed.reusableSnapshot!.prefix]
        : undefined,
      allocatedSlots: canReusePrefix ? 0 : prefixAllocated,
      initializationWrites: 0,
      sentinelWrites: canReusePrefix ? 0 : sentinelWrites,
      initialPrefixWrites: canReusePrefix ? 0 : sentinelWrites,
    },
  })

  const builtPrefix = canReusePrefix
    ? [...parsed.reusableSnapshot!.prefix]
    : representation === "exclusive"
      ? yield* buildExclusivePrefixWithTrace(values, context)
      : yield* buildInclusivePrefixWithTrace(values, context)

  const queryResults: CompletedQueryResult[] = []
  if (mode !== "construction" && values.length > 0) {
    const queryList =
      mode === "multiple-queries"
        ? (parsed.queries ?? (parsed.query ? [parsed.query] : []))
        : parsed.query
          ? [parsed.query]
          : []
    for (const q of queryList) {
      const res = yield* executeSingleRangeQueryWithTrace({
        values,
        prefix: builtPrefix,
        representation,
        query: q,
        computeAverage: mode === "range-average",
        context,
      })
      queryResults.push(res)
    }
  }

  yield context.record({
    type: "prefix.result",
    locationKey: mode === "construction" ? "prefix.complete" : "query.return",
    payload: {
      summary: {
        mode,
        representation,
        inputVersion,
        builtPrefix,
        queryResults,
        totalSubarrayMatches: null,
        matrixPrefix: null,
        rectangleResult: null,
        reusedSnapshot: canReusePrefix,
      },
    },
  })
}
