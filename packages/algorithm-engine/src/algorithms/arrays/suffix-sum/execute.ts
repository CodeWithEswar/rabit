import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { CompletedQueryResult } from "../../../structures/arrays/prefix-sum-state"
import { executeBidirectionalPrefixSuffixWithTrace } from "./bidirectional"
import {
  executeEquilibriumOptimizedWithTrace,
  executeEquilibriumPrecomputedWithTrace,
} from "./equilibrium"
import { buildExclusiveSuffixWithTrace } from "./exclusive"
import { buildFrequencySuffixWithTrace } from "./frequency-suffix"
import { buildInclusiveSuffixWithTrace } from "./inclusive"
import { buildPaddedSuffixWithTrace } from "./padded"
import { executePartitionAnalysisWithTrace } from "./partition"
import { executeProductExceptSelfWithTrace } from "./product-except-self"
import { executeSuffixRangeQueryWithTrace } from "./range-query"
import {
  computeSuffixInputVersion,
  normalizeEquilibriumStrategy,
  normalizeEquilibriumTarget,
  normalizeProductStrategy,
  normalizeSuffixMode,
  normalizeSuffixRepresentation,
  suffixSumInputSchema,
  type SuffixSumInput,
} from "./schema"

export function* executeSuffixSum(
  rawInput: SuffixSumInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, undefined> {
  const parsed = suffixSumInputSchema.parse(rawInput)
  const mode =
    variant &&
    variant !== "default" &&
    (variant !== "construction" || rawInput.mode === undefined)
      ? normalizeSuffixMode(variant)
      : parsed.mode

  const representation =
    mode === "frequency-suffix" || mode === "prefix-suffix"
      ? "padded-inclusive"
      : normalizeSuffixRepresentation(parsed.representation)

  const equilibriumStrategy = normalizeEquilibriumStrategy(parsed.equilibriumStrategy)
  const equilibriumTarget = normalizeEquilibriumTarget(parsed.equilibriumTarget)
  const productStrategy = normalizeProductStrategy(parsed.productStrategy)
  const values = [...parsed.values]
  const n = values.length
  const capacity = Math.max(n, parsed.capacity ?? n)

  const inputVersion = computeSuffixInputVersion({
    mode,
    representation,
    values,
    frequencyTarget: parsed.frequencyTarget,
    equilibriumStrategy,
    productStrategy,
  })

  const canReuse =
    Boolean(parsed.reusableSnapshot) &&
    parsed.reusableSnapshot!.inputVersion === inputVersion

  const allocatedSuffixSlots =
    mode === "construction" ||
    mode === "range-query" ||
    mode === "multiple-queries" ||
    mode === "suffix-average" ||
    mode === "frequency-suffix"
      ? representation === "padded-inclusive"
        ? n + 1
        : n
      : mode === "prefix-suffix" ||
          (mode === "equilibrium-index" && equilibriumStrategy === "precomputed")
        ? (n + 1) * 2
        : 0

  yield context.record({
    type: "suffix.initialized",
    locationKey: "suffix.allocate",
    metricDeltas: canReuse || allocatedSuffixSlots === 0
      ? {}
      : {
          allocationCount: 1,
          allocatedSlotCount: allocatedSuffixSlots,
          initializationWrites: allocatedSuffixSlots,
        },
    payload: {
      mode,
      representation,
      equilibriumStrategy,
      equilibriumTarget,
      productStrategy,
      input: values,
      capacity,
      frequencyTarget: mode === "frequency-suffix" ? parsed.frequencyTarget : null,
      inputVersion,
      reusedSnapshot: canReuse,
      prefilledSuffix: canReuse ? [...parsed.reusableSnapshot!.suffix] : undefined,
      prefilledPrefixCompare:
        canReuse && parsed.reusableSnapshot?.prefix
          ? [...parsed.reusableSnapshot.prefix]
          : undefined,
      allocatedSlots: canReuse ? 0 : allocatedSuffixSlots,
      sentinelWrites: 0,
      initializationWrites: canReuse ? 0 : allocatedSuffixSlots,
      initialSuffixWrites: 0,
    },
  })

  let builtSuffix: number[] = []
  let builtPrefix: number[] | null = null
  const queryResults: CompletedQueryResult[] = []
  let equilibriumIndices: number[] | null = null
  let equalPartitionBoundaries: number[] | null = null
  let minDiffValue: number | null = null
  let bestBoundaries: number[] | null = null
  let productOutput: string[] | null = null

  if (mode === "construction") {
    builtSuffix =
      representation === "inclusive"
        ? yield* buildInclusiveSuffixWithTrace(values, context)
        : representation === "exclusive"
          ? yield* buildExclusiveSuffixWithTrace(values, context)
          : yield* buildPaddedSuffixWithTrace(values, context)
  } else if (
    mode === "range-query" ||
    mode === "multiple-queries" ||
    mode === "suffix-average"
  ) {
    builtSuffix = canReuse
      ? [...parsed.reusableSnapshot!.suffix]
      : representation === "inclusive"
        ? yield* buildInclusiveSuffixWithTrace(values, context)
        : representation === "exclusive"
          ? yield* buildExclusiveSuffixWithTrace(values, context)
          : yield* buildPaddedSuffixWithTrace(values, context)

    const targetQueries =
      mode === "multiple-queries"
        ? (parsed.queries ?? (n > 0 ? [{ id: "q-default", left: 0, right: n - 1 }] : []))
        : parsed.query
          ? [parsed.query]
          : n > 0
            ? [
                {
                  id: "q-default",
                  left: Math.min(2, n - 1),
                  right: n - 1,
                },
              ]
            : []

    for (const q of targetQueries) {
      const res = yield* executeSuffixRangeQueryWithTrace({
        values,
        suffix: builtSuffix,
        representation,
        query: q,
        computeAverage: mode === "suffix-average",
        context,
      })
      queryResults.push(res)
    }
  } else if (mode === "frequency-suffix") {
    builtSuffix = canReuse
      ? [...parsed.reusableSnapshot!.suffix]
      : yield* buildFrequencySuffixWithTrace(values, parsed.frequencyTarget, context)

    if (n > 0) {
      const q = parsed.query ?? { id: "q-freq", left: 0, right: n - 1 }
      const indicators = values.map((v) => (v === parsed.frequencyTarget ? 1 : 0))
      const res = yield* executeSuffixRangeQueryWithTrace({
        values: indicators,
        suffix: builtSuffix,
        representation: "padded-inclusive",
        query: q,
        computeAverage: false,
        context,
      })
      queryResults.push(res)
    }
  } else if (mode === "prefix-suffix") {
    const bi = yield* executeBidirectionalPrefixSuffixWithTrace({
      values,
      selectedBoundary: parsed.splitBoundary,
      context,
    })
    builtPrefix = bi.prefix
    builtSuffix = bi.suffix
  } else if (mode === "equilibrium-index") {
    if (equilibriumStrategy === "precomputed") {
      const eq = yield* executeEquilibriumPrecomputedWithTrace({
        values,
        target: equilibriumTarget,
        context,
      })
      builtPrefix = eq.prefix
      builtSuffix = eq.suffix
      equilibriumIndices = eq.indices
    } else {
      const eq = yield* executeEquilibriumOptimizedWithTrace({
        values,
        target: equilibriumTarget,
        context,
      })
      equilibriumIndices = eq.indices
    }
  } else if (mode === "equal-partition" || mode === "minimum-partition-difference") {
    const part = yield* executePartitionAnalysisWithTrace({
      values,
      equalOnly: mode === "equal-partition",
      context,
    })
    equalPartitionBoundaries = part.equalBoundaries
    if (part.minResult) {
      minDiffValue = part.minResult.difference
      bestBoundaries = part.minResult.boundaries
    } else {
      minDiffValue = null
      bestBoundaries = []
    }
  } else if (mode === "product-except-self") {
    productOutput = yield* executeProductExceptSelfWithTrace({
      values,
      strategy: productStrategy,
      context,
    })
  }

  yield context.record({
    type: "suffix.result",
    locationKey: "suffix.complete",
    payload: {
      summary: {
        mode,
        representation,
        inputVersion,
        builtSuffix,
        builtPrefix,
        queryResults,
        equilibriumIndices,
        firstEquilibriumIndex:
          equilibriumIndices && equilibriumIndices.length > 0
            ? equilibriumIndices[0]!
            : mode === "equilibrium-index"
              ? -1
              : null,
        equalPartitionBoundaries,
        minimumPartitionDifference: minDiffValue,
        bestPartitionBoundaries: bestBoundaries,
        productOutput,
        reusedSnapshot: canReuse,
      },
    },
  })
}
