import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  CoverageResult,
  EndpointConvention,
  RangeUpdateSpec,
} from "../../../structures/arrays/difference-array-state"
import { reconstructWithTrace } from "./reconstruction"
import { executeBatchUpdatesWithTrace } from "./batch-update"

/**
 * Pure coverage computation helper reusing contiguous region discovery on reconstructed coverage.
 */
export function summarizeCoverage(coverage: readonly number[]): CoverageResult {
  const domainLength = coverage.length
  if (domainLength === 0) {
    return {
      domainLength: 0,
      coverage: [],
      maximumOverlap: null,
      firstMaximizingIndex: null,
      maximizingIndices: [],
      contiguousRegions: [],
    }
  }

  let maxOverlap = coverage[0]!
  for (let i = 1; i < domainLength; i++) {
    if (coverage[i]! > maxOverlap) {
      maxOverlap = coverage[i]!
    }
  }

  const maximizingIndices: number[] = []
  const contiguousRegions: { start: number; end: number; overlap: number }[] = []

  for (let i = 0; i < domainLength; i++) {
    if (coverage[i]! === maxOverlap) {
      maximizingIndices.push(i)
      const prevRegion = contiguousRegions[contiguousRegions.length - 1]
      if (prevRegion && prevRegion.end === i - 1) {
        prevRegion.end = i
      } else {
        contiguousRegions.push({ start: i, end: i, overlap: maxOverlap })
      }
    }
  }

  return {
    domainLength,
    coverage: [...coverage],
    maximumOverlap: maxOverlap,
    firstMaximizingIndex: maximizingIndices[0] ?? null,
    maximizingIndices,
    contiguousRegions,
  }
}

/**
 * Computes interval coverage (and optional maximum overlap summary) by reusing
 * the padded difference range-add kernel + prefix reconstruction.
 */
export function* executeCoverageWithTrace(params: {
  difference: number[]
  intervals: readonly RangeUpdateSpec[]
  domainLength: number
  endpointConvention: EndpointConvention
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<
  ExecutionEvent,
  { output: number[]; coverageResult: CoverageResult; rejected: boolean },
  undefined
> {
  const { difference, intervals, domainLength, endpointConvention, context } =
    params

  const normalizedIntervals: RangeUpdateSpec[] = intervals.map((item) => ({
    ...item,
    delta: item.delta ?? 1,
  }))

  const batchResult = yield* executeBatchUpdatesWithTrace({
    difference,
    updates: normalizedIntervals,
    logicalLength: domainLength,
    representation: "padded",
    endpointConvention,
    deferredReconstruction: true,
    context,
  })

  if (batchResult.rejected) {
    return {
      output: [],
      coverageResult: summarizeCoverage([]),
      rejected: true,
    }
  }

  const output = yield* reconstructWithTrace({
    difference,
    logicalLength: domainLength,
    representation: "padded",
    context,
  })

  return {
    output,
    coverageResult: summarizeCoverage(output),
    rejected: false,
  }
}
