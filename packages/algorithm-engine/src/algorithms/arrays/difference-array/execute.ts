import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  CoverageResult,
  DifferenceComparisonMetrics,
} from "../../../structures/arrays/difference-array-state"
import { executeBatchUpdatesWithTrace } from "./batch-update"
import { buildDifferenceWithTrace } from "./construction"
import { executeCoverageWithTrace } from "./coverage"
import { buildMatrixDifferenceWithTrace } from "./matrix-difference"
import { reconstructMatrixWithTrace } from "./matrix-reconstruction"
import { directRangeAdd } from "./range-update"
import { reconstructWithTrace } from "./reconstruction"
import { executeRectangleUpdatesWithTrace } from "./rectangle-update"
import {
  computeDifferenceInputVersion,
  differenceArrayInputSchema,
  isMatrixDifferenceMode,
  normalizeDifferenceEndpointConvention,
  normalizeDifferenceMode,
  normalizeDifferenceRepresentation,
  type DifferenceArrayInput,
} from "./schema"

export function* executeDifferenceArray(
  rawInput: DifferenceArrayInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, undefined> {
  const parsed = differenceArrayInputSchema.parse(rawInput)
  const mode =
    variant &&
    variant !== "default" &&
    (variant !== "single-update" || rawInput.mode === undefined)
      ? normalizeDifferenceMode(variant)
      : parsed.mode

  const representation = normalizeDifferenceRepresentation(parsed.representation)
  const endpointConvention = normalizeDifferenceEndpointConvention(
    parsed.endpointConvention,
  )
  const values = [...parsed.values]
  const n = values.length
  const capacity = Math.max(n, parsed.capacity ?? n)
  const matrixInput = (parsed.matrix ?? []).map((row) => [...row])
  const updates = (parsed.updates ?? []).map((u) => ({ ...u }))
  const rectangles = (parsed.rectangles ?? []).map((r) => ({ ...r }))
  const isMatrix = isMatrixDifferenceMode(mode)

  const inputVersion = computeDifferenceInputVersion({
    mode,
    representation,
    values,
    matrix: matrixInput,
  })

  if (isMatrix) {
    const rows = matrixInput.length
    const cols = rows === 0 ? 0 : (matrixInput[0]?.length ?? 0)
    const allocatedSlots = (rows + 1) * (cols + 1)
    const canReuseMatrix =
      Boolean(parsed.reusableMatrixSnapshot) &&
      parsed.reusableMatrixSnapshot!.inputVersion === inputVersion &&
      parsed.reusableMatrixSnapshot!.rows === rows &&
      parsed.reusableMatrixSnapshot!.cols === cols

    yield context.record({
      type: "difference.initialized",
      locationKey: "difference.allocate",
      metricDeltas: canReuseMatrix
        ? {}
        : {
            allocationCount: 1,
            allocatedSlotCount: allocatedSlots,
            initializationWrites: allocatedSlots,
          },
      payload: {
        mode,
        representation: "padded",
        endpointConvention: "inclusive",
        inputVersion,
        reusedSnapshot: canReuseMatrix,
        original: [],
        capacity,
        updates: [],
        matrixInput,
        allocatedSlots: canReuseMatrix ? 0 : allocatedSlots,
        initializationWrites: canReuseMatrix ? 0 : allocatedSlots,
        prefilledMatrixDifference: canReuseMatrix
          ? parsed.reusableMatrixSnapshot!.differenceMatrix.map((row) => [...row])
          : undefined,
      },
    })

    const matrixDifference = canReuseMatrix
      ? parsed.reusableMatrixSnapshot!.differenceMatrix.map((row) => [...row])
      : yield* buildMatrixDifferenceWithTrace({
          matrix: matrixInput,
          context,
        })

    const directMatrix = matrixInput.map((row) => [...row])
    let matrixOutputIsCurrent = false
    let matrixOutput: (number | null)[][] = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => null),
    )

    if (mode === "matrix-update" || mode === "matrix-reconstruction") {
      if (rectangles.length > 0) {
        const rectOutcome = yield* executeRectangleUpdatesWithTrace({
          matrixDifference,
          directMatrix,
          rectangles,
          rows,
          cols,
          deferredReconstruction:
            mode === "matrix-update" ? parsed.deferredReconstruction : true,
          context,
        })
        if (rectOutcome.rejected) {
          yield context.record({
            type: "difference.result",
            locationKey: "update.validate",
            payload: {
              outputIsCurrent: true,
              matrixDifference: matrixDifference.map((row) => [...row]),
              matrixOutput: matrixInput.map((row) => [...row]),
              directMatrixOutput: matrixInput.map((row) => [...row]),
              matrixOutputIsCurrent: true,
              summaryFormula: "Rejected invalid rectangle batch",
              summaryDetail:
                rectOutcome.entries[0]?.reason ??
                "Rectangle batch rejected without mutating committed difference matrix.",
            },
          })
          return
        }
      }

      if (mode === "matrix-reconstruction" || parsed.reconstructAtEnd) {
        matrixOutput = yield* reconstructMatrixWithTrace({
          matrixDifference,
          rows,
          cols,
          context,
        })
        matrixOutputIsCurrent = true
      }
    } else {
      matrixOutput = matrixInput.map((row) => [...row])
      matrixOutputIsCurrent = true
    }

    yield context.record({
      type: "difference.result",
      locationKey: "matrix.reconstruct-cell",
      payload: {
        outputIsCurrent: matrixOutputIsCurrent,
        matrixDifference: matrixDifference.map((row) => [...row]),
        matrixOutput: matrixOutput.map((row) => [...row]),
        directMatrixOutput: directMatrix.map((row) => [...row]),
        matrixOutputIsCurrent,
        summaryFormula: `${rows + 1}×${cols + 1} padded difference matrix`,
        summaryDetail:
          mode === "matrix-construction"
            ? `Built (${rows + 1}×${cols + 1}) zero-extended difference matrix for ${rows}×${cols} input.`
            : `Processed ${rectangles.filter((r) => r.enabled !== false).length} rectangle update(s) in Θ(1) corners per rectangle.`,
      },
    })
    return
  }

  // 1D Difference modes
  const effectiveRepresentation =
    mode === "range-coverage" || mode === "maximum-overlap"
      ? "padded"
      : representation
  const diffLength = effectiveRepresentation === "padded" ? n + 1 : n
  const canReuse1D =
    Boolean(parsed.reusableSnapshot) &&
    parsed.reusableSnapshot!.inputVersion === inputVersion &&
    parsed.reusableSnapshot!.representation === effectiveRepresentation &&
    parsed.reusableSnapshot!.logicalLength === n

  yield context.record({
    type: "difference.initialized",
    locationKey: "difference.allocate",
    metricDeltas: canReuse1D
      ? {}
      : {
          allocationCount: 1,
          allocatedSlotCount: diffLength,
          initializationWrites: diffLength,
        },
    payload: {
      mode,
      representation: effectiveRepresentation,
      endpointConvention,
      inputVersion,
      reusedSnapshot: canReuse1D,
      original: values,
      capacity,
      updates,
      matrixInput: [],
      allocatedSlots: canReuse1D ? 0 : diffLength,
      initializationWrites: canReuse1D ? 0 : diffLength,
      prefilledDifference: canReuse1D
        ? [...parsed.reusableSnapshot!.difference]
        : undefined,
    },
  })

  const difference = canReuse1D
    ? [...parsed.reusableSnapshot!.difference]
    : yield* buildDifferenceWithTrace({
        values,
        representation: effectiveRepresentation,
        context,
      })

  const constructionReads =
    n === 0
      ? 0
      : effectiveRepresentation === "padded"
        ? 2 * n
        : 2 * n - 1
  const constructionWrites =
    effectiveRepresentation === "padded" ? n + 1 : n

  if (mode === "construction") {
    yield context.record({
      type: "difference.result",
      locationKey: "difference.write",
      payload: {
        difference: [...difference],
        output: [...values],
        outputIsCurrent: true,
        matrixOutputIsCurrent: true,
        summaryFormula: `${effectiveRepresentation} D = [${difference.join(", ")}]`,
        summaryDetail: `Constructed ${effectiveRepresentation} difference array of length ${difference.length}.`,
      },
    })
    return
  }

  if (mode === "reconstruction") {
    const output = yield* reconstructWithTrace({
      difference,
      logicalLength: n,
      representation: effectiveRepresentation,
      verifySentinel: parsed.verifySentinelAfterReconstruction,
      context,
    })
    yield context.record({
      type: "difference.result",
      locationKey: "reconstruction.write",
      payload: {
        difference: [...difference],
        output: [...output],
        outputIsCurrent: true,
        matrixOutputIsCurrent: true,
        summaryFormula: `Output = [${output.join(", ")}]`,
        summaryDetail: `Reconstructed all ${n} elements from difference buffer.`,
      },
    })
    return
  }

  if (mode === "range-coverage" || mode === "maximum-overlap") {
    const coverageOutcome = yield* executeCoverageWithTrace({
      difference,
      intervals: updates,
      domainLength: n,
      endpointConvention,
      context,
    })
    if (coverageOutcome.rejected) {
      yield context.record({
        type: "difference.result",
        locationKey: "update.validate",
        payload: {
          difference: [...difference],
          output: [...values],
          outputIsCurrent: true,
          matrixOutputIsCurrent: true,
          coverageResult: coverageOutcome.coverageResult,
          summaryFormula: "Coverage batch rejected",
          summaryDetail: "Rejected invalid interval in coverage batch; state unchanged.",
        },
      })
      return
    }

    const cov: CoverageResult = coverageOutcome.coverageResult
    yield context.record({
      type: "difference.result",
      locationKey: "reconstruction.write",
      payload: {
        difference: [...difference],
        output: [...coverageOutcome.output],
        outputIsCurrent: true,
        matrixOutputIsCurrent: true,
        coverageResult: cov,
        summaryFormula:
          cov.maximumOverlap !== null
            ? `Max overlap = ${cov.maximumOverlap} at [${cov.maximizingIndices.join(", ")}]`
            : "Empty coverage domain (null)",
        summaryDetail:
          cov.maximumOverlap !== null
            ? `Computed coverage across ${n} positions; peak overlap ${cov.maximumOverlap} at indices [${cov.maximizingIndices.join(", ")}].`
            : "Empty domain returns null maximum overlap.",
      },
    })
    return
  }

  // Update modes: single-update, multiple-updates, direct-comparison, boundary-cancellation
  const directArray = [...values]
  const batchOutcome = yield* executeBatchUpdatesWithTrace({
    difference,
    directArray: mode === "direct-comparison" ? directArray : undefined,
    updates,
    logicalLength: n,
    representation: effectiveRepresentation,
    endpointConvention,
    deferredReconstruction: parsed.deferredReconstruction,
    undoLastApplied: parsed.undoLastApplied,
    redoLastUndone: parsed.redoLastUndone,
    context,
  })

  if (batchOutcome.rejected) {
    yield context.record({
      type: "difference.result",
      locationKey: "update.validate",
      payload: {
        difference: [...difference],
        output: [...values],
        outputIsCurrent: true,
        directOutput: mode === "direct-comparison" ? [...values] : undefined,
        matrixOutputIsCurrent: true,
        summaryFormula: "Update batch rejected (0 mutations)",
        summaryDetail:
          batchOutcome.entries[0]?.reason ??
          "Invalid batch rejected atomically without modifying committed state.",
      },
    })
    return
  }

  let finalOutput: (number | null)[] = [...values]
  let outputIsCurrent = updates.filter((u) => u.enabled !== false).length === 0

  if (parsed.reconstructAtEnd || mode === "direct-comparison") {
    finalOutput = yield* reconstructWithTrace({
      difference,
      logicalLength: n,
      representation: effectiveRepresentation,
      verifySentinel: parsed.verifySentinelAfterReconstruction,
      context,
    })
    outputIsCurrent = true
  } else if (parsed.deferredReconstruction) {
    outputIsCurrent = updates.filter((u) => u.enabled !== false).length === 0
  }

  let comparison: DifferenceComparisonMetrics | undefined
  if (mode === "direct-comparison") {
    let directReads = 0
    let directAdds = 0
    let directWrites = 0
    // Recompute direct comparison oracle counts across applied updates cleanly
    const oracleDirect = [...values]
    for (const entry of batchOutcome.entries) {
      if (entry.status === "applied" && entry.inclusiveRight !== null) {
        const res = directRangeAdd(
          oracleDirect,
          entry.startIndex!,
          entry.inclusiveRight,
          entry.delta,
        )
        directReads += res.reads
        directAdds += res.additions
        directWrites += res.writes
      }
    }
    const boundaryReads = batchOutcome.entries.reduce(
      (sum, e) => sum + e.boundaryReads,
      0,
    )
    const boundaryWrites = batchOutcome.entries.reduce(
      (sum, e) => sum + e.boundaryWrites,
      0,
    )
    const reconReads = n
    const reconAdds = n
    const reconWrites = n
    const matches =
      finalOutput.length === oracleDirect.length &&
      finalOutput.every((v, idx) => v === oracleDirect[idx])

    comparison = {
      directInputReads: directReads,
      directAdditions: directAdds,
      directElementWrites: directWrites,
      directTotalAffected: directWrites,
      differenceConstructionReads: canReuse1D ? 0 : constructionReads,
      differenceConstructionWrites: canReuse1D ? 0 : constructionWrites,
      differenceBoundaryReads: boundaryReads,
      differenceBoundaryWrites: boundaryWrites,
      differenceReconstructionReads: reconReads,
      differenceReconstructionAdditions: reconAdds,
      differenceReconstructionWrites: reconWrites,
      differenceTotalWrites:
        (canReuse1D ? 0 : constructionWrites) + boundaryWrites + reconWrites,
      outputsMatch: matches,
    }
  }

  yield context.record({
    type: "difference.result",
    locationKey: outputIsCurrent ? "reconstruction.write" : "update.commit",
    payload: {
      difference: [...difference],
      output: [...finalOutput],
      outputIsCurrent,
      directOutput: mode === "direct-comparison" ? directArray : undefined,
      comparison,
      matrixOutputIsCurrent: true,
      summaryFormula: outputIsCurrent
        ? `Output = [${finalOutput.join(", ")}]`
        : `D = [${difference.join(", ")}] (reconstruction deferred)`,
      summaryDetail: outputIsCurrent
        ? `Applied ${batchOutcome.entries.filter((e) => e.status === "applied").length} update(s) and reconstructed output.`
        : `Recorded ${batchOutcome.entries.filter((e) => e.status === "applied").length} update(s) into D; reconstruction deferred.`,
    },
  })
}
