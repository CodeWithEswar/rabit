import { describe, expect, it } from "vitest"
import { generateExecutionTrace } from "../../../core/trace-builder"
import {
  applyUniversalEvent,
} from "../../../core/state-reducer"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { createSeededRng } from "../../../validation/input-validation"
import {
  buildMatrixDifference,
  buildPaddedDifference,
  buildStandardDifference,
  differenceArrayAlgorithm,
  directRangeAdd,
  directRectangleAdd,
  reconstructFromDifference,
  reconstructMatrix,
  verify1DDifferenceInvariants,
  verify2DDifferenceInvariants,
  verifyClosedSignalInvariant,
  verifyMatrixZeroSums,
  type DifferenceArrayInput,
} from "./index"

function runDiff(input: DifferenceArrayInput) {
  const out = generateExecutionTrace(differenceArrayAlgorithm, input)
  if (!out.ok) {
    throw new Error(`Trace generation failed: ${out.message}`)
  }
  return {
    trace: out.trace,
    finalState: out.trace.finalState,
    diff: out.trace.finalState.differenceArrayState!,
  }
}

describe("Difference Array & Range Update Engine", () => {
  it("Fixture A & B: standard and padded construction match exact metrics and signed recurrence", () => {
    const std = runDiff({
      mode: "construction",
      representation: "standard",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8, 10, 12],
      deferredReconstruction: true,
      reconstructAtEnd: false,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(std.diff.difference).toEqual([2, 2, 2, 2, 2, 2])
    expect(std.diff.metrics.inputReads).toBe(11)
    expect(std.diff.metrics.subtractions).toBe(5)
    expect(std.diff.metrics.negations).toBe(0)
    expect(std.diff.metrics.differenceWrites).toBe(6)

    const pad = runDiff({
      mode: "construction",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8, 10, 12],
      deferredReconstruction: true,
      reconstructAtEnd: false,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(pad.diff.difference).toEqual([2, 2, 2, 2, 2, 2, -12])
    expect(pad.diff.closedSignalSum).toBe(0)
    expect(pad.diff.closedSignalValid).toBe(true)
    expect(pad.diff.metrics.inputReads).toBe(12)
    expect(pad.diff.metrics.subtractions).toBe(5)
    expect(pad.diff.metrics.negations).toBe(1)
    expect(pad.diff.metrics.differenceWrites).toBe(7)
    expect(buildPaddedDifference([4, -2, 3, -5, 6])).toEqual([
      4, -6, 5, -8, 11, -6,
    ])
  })

  it("Fixture C, D, E, H, I: single/negative/full/singleton/empty & deferred stale output", () => {
    const single = runDiff({
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8, 10, 12],
      updates: [{ id: "u1", left: 1, right: 3, delta: 5 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(single.diff.difference).toEqual([2, 7, 2, 2, -3, 2, -12])
    expect(single.diff.output).toEqual([2, 9, 11, 13, 10, 12])
    expect(single.diff.metrics.boundaryReads).toBe(2)
    expect(single.diff.metrics.boundaryWrites).toBe(2)
    expect(single.diff.outputIsCurrent).toBe(true)

    const deferred = runDiff({
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8, 10, 12],
      updates: [{ id: "u1", left: 1, right: 3, delta: 5 }],
      deferredReconstruction: true,
      reconstructAtEnd: false,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(deferred.diff.difference).toEqual([2, 7, 2, 2, -3, 2, -12])
    expect(deferred.diff.output).toEqual([2, 4, 6, 8, 10, 12])
    expect(deferred.diff.outputIsCurrent).toBe(false)

    const fullRange = runDiff({
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [1, 2, 3],
      updates: [{ id: "u-full", left: 0, right: 2, delta: 4 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(fullRange.diff.difference).toEqual([5, 1, 1, -7])
    expect(fullRange.diff.output).toEqual([5, 6, 7])

    const stdEnd = runDiff({
      mode: "single-update",
      representation: "standard",
      endpointConvention: "inclusive",
      values: [1, 2, 3],
      updates: [{ id: "u-end", left: 0, right: 2, delta: 4 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(stdEnd.diff.difference).toEqual([5, 1, 1])
    expect(stdEnd.diff.output).toEqual([5, 6, 7])
    expect(stdEnd.diff.metrics.boundaryWrites).toBe(1)
    expect(stdEnd.diff.metrics.boundaryReads).toBe(1)

    const neg = runDiff({
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [5, 5, 5, 5, 5],
      updates: [{ id: "u-neg", left: 1, right: 3, delta: -2 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(neg.diff.output).toEqual([5, 3, 3, 3, 5])

    const singleton = runDiff({
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [42],
      updates: [{ id: "u-one", left: 0, right: 0, delta: 8 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(singleton.diff.difference).toEqual([50, -50])
    expect(singleton.diff.output).toEqual([50])

    const empty = runDiff({
      mode: "construction",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [],
      updates: [],
      deferredReconstruction: true,
      reconstructAtEnd: false,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(empty.diff.difference).toEqual([0])
    expect(empty.diff.output).toEqual([])
    expect(buildStandardDifference([])).toEqual([])

    const rejectedEmpty = runDiff({
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [],
      updates: [{ id: "bad", left: 0, right: 0, delta: 5 }],
      deferredReconstruction: true,
      reconstructAtEnd: false,
      rejectInvalidNonMutating: true,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(rejectedEmpty.diff.difference).toEqual([0])
    expect(rejectedEmpty.diff.updateHistory.rejectedCount).toBe(1)
  })

  it("Fixture F, G & O: overlapping updates, cancellation, undo/redo, half-open no-op, and invalid batch rejection", () => {
    const overlapping = runDiff({
      mode: "multiple-updates",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [0, 0, 0, 0, 0, 0],
      updates: [
        { id: "u1", left: 1, right: 3, delta: 5 },
        { id: "u2", left: 2, right: 5, delta: 2 },
        { id: "u3", left: 0, right: 2, delta: -1 },
      ],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(overlapping.diff.difference).toEqual([-1, 5, 2, 1, -5, 0, -2])
    expect(overlapping.diff.output).toEqual([-1, 4, 6, 7, 2, 2])
    expect(overlapping.diff.metrics.boundaryWrites).toBe(6)

    const cancelled = runDiff({
      mode: "boundary-cancellation",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [1, 2, 3, 4],
      updates: [
        { id: "c1", left: 1, right: 3, delta: 7 },
        { id: "c2", left: 1, right: 3, delta: -7 },
      ],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(cancelled.diff.output).toEqual([1, 2, 3, 4])
    expect(cancelled.diff.closedSignalSum).toBe(0)

    const undone = runDiff({
      mode: "multiple-updates",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8],
      updates: [{ id: "u-only", left: 1, right: 2, delta: 10 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: true,
      redoLastUndone: false,
    })
    expect(undone.diff.output).toEqual([2, 4, 6, 8])

    const redone = runDiff({
      mode: "multiple-updates",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8],
      updates: [{ id: "u-only", left: 1, right: 2, delta: 10 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: true,
      redoLastUndone: true,
    })
    expect(redone.diff.output).toEqual([2, 14, 16, 8])

    const halfOpenNoop = runDiff({
      mode: "single-update",
      representation: "padded",
      endpointConvention: "half-open",
      values: [2, 4, 6],
      updates: [{ id: "ho-noop", left: 1, right: 1, delta: 9 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(halfOpenNoop.diff.output).toEqual([2, 4, 6])
    expect(halfOpenNoop.diff.metrics.boundaryWrites).toBe(0)

    const invalidBatch = runDiff({
      mode: "multiple-updates",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [1, 2, 3],
      updates: [
        { id: "ok", left: 0, right: 1, delta: 5 },
        { id: "bad", left: 2, right: 4, delta: 3 },
      ],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: true,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(invalidBatch.diff.output).toEqual([1, 2, 3])
    expect(invalidBatch.diff.difference).toEqual([1, 1, 1, -3])
    expect(invalidBatch.diff.updateHistory.rejectedCount).toBe(1)
  })

  it("Fixture K, L, M, N: interval coverage, maximum overlap, 2D matrix construction, rectangle updates, and reconstruction", () => {
    const coverage = runDiff({
      mode: "maximum-overlap",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [0, 0, 0, 0, 0, 0, 0],
      updates: [
        { id: "i1", left: 1, right: 3, delta: 1 },
        { id: "i2", left: 2, right: 5, delta: 1 },
        { id: "i3", left: 4, right: 6, delta: 1 },
      ],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(coverage.diff.output).toEqual([0, 1, 2, 2, 2, 2, 1])
    expect(coverage.diff.coverageResult?.maximumOverlap).toBe(2)
    expect(coverage.diff.coverageResult?.maximizingIndices).toEqual([2, 3, 4, 5])
    expect(coverage.diff.coverageResult?.contiguousRegions).toEqual([
      { start: 2, end: 5, overlap: 2 },
    ])

    const emptyCov = runDiff({
      mode: "maximum-overlap",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [],
      updates: [],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(emptyCov.diff.coverageResult?.maximumOverlap).toBeNull()
    expect(emptyCov.diff.coverageResult?.maximizingIndices).toEqual([])

    const matUpdate = runDiff({
      mode: "matrix-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      matrix: [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      rectangles: [{ id: "r1", r1: 0, c1: 1, r2: 1, c2: 2, delta: 5 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(matUpdate.diff.matrixDifference).toEqual([
      [1, 6, 1, -8],
      [3, 0, 0, -3],
      [3, -5, 0, 2],
      [-7, -1, -1, 9],
    ])
    expect(matUpdate.diff.matrixOutput).toEqual([
      [1, 7, 8],
      [4, 10, 11],
      [7, 8, 9],
    ])
    expect(matUpdate.diff.matrixRowZeroSumsValid).toBe(true)
    expect(matUpdate.diff.matrixColZeroSumsValid).toBe(true)

    const matSingleton = runDiff({
      mode: "matrix-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [7],
      matrix: [[7]],
      rectangles: [{ id: "r-one", r1: 0, c1: 0, r2: 0, c2: 0, delta: -3 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(matSingleton.diff.matrixDifference).toEqual([
      [4, -4],
      [-4, 4],
    ])
    expect(matSingleton.diff.matrixOutput).toEqual([[4]])

    const matInv = verify2DDifferenceInvariants({
      matrixInput: [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      matrixDifference: matUpdate.diff.matrixDifference.map((row) =>
        row.map((v) => v ?? 0),
      ),
      matrixOutput: matUpdate.diff.matrixOutput.map((row) =>
        row.map((v) => v ?? 0),
      ),
      expectedDirectMatrix: matUpdate.diff.directMatrixOutput.map((row) =>
        row.map((v) => v ?? 0),
      ),
    })
    expect(matInv.valid).toBe(true)
  })

  it("Property-based verification against brute-force direct oracles, order independence, and deterministic seek", () => {
    const rng = createSeededRng(202608)
    for (let trial = 0; trial < 20; trial++) {
      const n = Math.floor(rng() * 14) + 1
      const values = Array.from(
        { length: n },
        () => Math.floor(rng() * 41) - 20,
      )
      const q = Math.floor(rng() * 8) + 1
      const updates = Array.from({ length: q }, (_, i) => {
        const a = Math.floor(rng() * n)
        const b = Math.floor(rng() * n)
        return {
          id: `p-${trial}-${i}`,
          left: Math.min(a, b),
          right: Math.max(a, b),
          delta: Math.floor(rng() * 31) - 15,
        }
      })

      const directOracle = [...values]
      for (const u of updates) {
        directRangeAdd(directOracle, u.left, u.right, u.delta)
      }

      const fwd = runDiff({
        mode: "direct-comparison",
        representation: "padded",
        endpointConvention: "inclusive",
        values,
        updates,
        deferredReconstruction: true,
        reconstructAtEnd: true,
        rejectInvalidNonMutating: false,
        verifySentinelAfterReconstruction: true,
        undoLastApplied: false,
        redoLastUndone: false,
      })

      expect(fwd.diff.output).toEqual(directOracle)
      expect(fwd.diff.comparison?.outputsMatch).toBe(true)
      expect(fwd.diff.closedSignalSum).toBe(0)

      const reversedUpdates = [...updates].reverse()
      const rev = runDiff({
        mode: "multiple-updates",
        representation: "padded",
        endpointConvention: "inclusive",
        values,
        updates: reversedUpdates,
        deferredReconstruction: true,
        reconstructAtEnd: true,
        rejectInvalidNonMutating: false,
        verifySentinelAfterReconstruction: false,
        undoLastApplied: false,
        redoLastUndone: false,
      })
      expect(rev.diff.output).toEqual(directOracle)

      const inv = verify1DDifferenceInvariants({
        original: values,
        difference: fwd.diff.difference.map((v) => v ?? 0),
        output: fwd.diff.output.map((v) => v ?? 0),
        expectedDirect: directOracle,
        representation: "padded",
      })
      expect(inv.valid).toBe(true)
      expect(reconstructFromDifference(buildStandardDifference(values), n)).toEqual(
        values,
      )
      expect(verifyClosedSignalInvariant(buildPaddedDifference(values)).valid).toBe(
        true,
      )
    }

    // 2D matrix random oracle check (including single row/col shapes)
    for (const [rows, cols] of [
      [1, 5],
      [5, 1],
      [3, 4],
    ] as const) {
      const mat = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => Math.floor(rng() * 19) - 9),
      )
      const directMat = mat.map((r) => [...r])
      const rects = Array.from({ length: 4 }, (_, idx) => {
        const rA = Math.floor(rng() * rows)
        const rB = Math.floor(rng() * rows)
        const cA = Math.floor(rng() * cols)
        const cB = Math.floor(rng() * cols)
        const rect = {
          id: `mr-${idx}`,
          r1: Math.min(rA, rB),
          c1: Math.min(cA, cB),
          r2: Math.max(rA, rB),
          c2: Math.max(cA, cB),
          delta: Math.floor(rng() * 15) - 7,
        }
        directRectangleAdd(directMat, rect)
        return rect
      })
      const matRun = runDiff({
        mode: "matrix-update",
        representation: "padded",
        endpointConvention: "inclusive",
        values: [],
        matrix: mat,
        rectangles: rects,
        deferredReconstruction: true,
        reconstructAtEnd: true,
        rejectInvalidNonMutating: false,
        verifySentinelAfterReconstruction: false,
        undoLastApplied: false,
        redoLastUndone: false,
      })
      expect(matRun.diff.matrixOutput).toEqual(directMat)
      const pureMatDiff = buildMatrixDifference(mat)
      expect(reconstructMatrix(pureMatDiff, rows, cols)).toEqual(mat)
      expect(verifyMatrixZeroSums(pureMatDiff)).toEqual({
        rowZeroSumsValid: true,
        colZeroSumsValid: true,
      })
    }

    // Reversible seeking replay test
    const seekInput: DifferenceArrayInput = {
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8],
      updates: [{ id: "seek-1", left: 1, right: 2, delta: 3 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    }
    const out = generateExecutionTrace(differenceArrayAlgorithm, seekInput)
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const midIdx = Math.floor(out.trace.events.length / 2)
    const replayRes = reconstructStateAtStep(out.trace, applyUniversalEvent, midIdx)
    let stepState = differenceArrayAlgorithm.createInitialState(seekInput)
    for (let i = 0; i <= midIdx; i++) {
      stepState = applyUniversalEvent(stepState, out.trace.events[i]!)
    }
    expect(replayRes.state.differenceArrayState).toEqual(
      stepState.differenceArrayState,
    )
  })
})
