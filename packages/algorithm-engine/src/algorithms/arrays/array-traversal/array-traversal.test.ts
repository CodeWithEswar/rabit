import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  arrayTraversalAlgorithm,
  computeReferenceTraversalResult,
  computeSimulatedAddress,
  computeTraversalSchedule,
  createDefaultAlgorithmRegistry,
  createSeededRng,
  generateExecutionTrace,
  reconstructStateAtStep,
} from "../../../index"
import {
  ARRAY_TRAVERSAL_CLASSIC_VALUES,
  ARRAY_TRAVERSAL_DUPLICATES_VALUES,
} from "./presets"
import type {
  TraversalDirection,
  TraversalOperation,
} from "../../../structures/arrays/array-traversal-state"

describe("Phase 20.3.01 — Array Traversal Production Engine", () => {
  it("registers under arrays category with clean metadata and non-mutating source", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const def = registry.getProduction("array-traversal")
    expect(def).toBeTruthy()
    expect(def?.category).toBe("arrays")
    expect(def?.rendererId).toBe("array-cells")
    expect(def?.supportedRenderers).toEqual([
      "array-cells",
      "array-memory",
      "array-bars",
    ])
  })

  it("satisfies Deterministic Fixtures A through N cleanly", () => {
    // Fixture A: Forward traversal [12, 7, 25, 9, 18, 4], stride 1
    const resA = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
      direction: "forward",
      stride: 1,
      operation: "visit",
    })
    expect(resA.ok).toBe(true)
    if (!resA.ok) throw new Error(resA.message)
    expect(resA.trace.finalState.arrayTraversalState?.visitedIndices).toEqual([
      0, 1, 2, 3, 4, 5,
    ])
    expect(resA.trace.finalMetrics.reads).toBe(6)
    expect(resA.trace.finalMetrics.writes).toBe(0)
    expect(resA.trace.finalMetrics.comparisons).toBe(0)

    // Fixture B: Reverse traversal
    const resB = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
      direction: "reverse",
      stride: 1,
      operation: "visit",
    })
    expect(resB.ok).toBe(true)
    if (!resB.ok) throw new Error(resB.message)
    expect(resB.trace.finalState.arrayTraversalState?.visitedIndices).toEqual([
      5, 4, 3, 2, 1, 0,
    ])
    expect(resB.trace.finalState.arrayTraversalState?.visitedValues).toEqual([
      4, 18, 9, 25, 7, 12,
    ])
    expect(resB.trace.finalMetrics.reads).toBe(6)
    expect(resB.trace.finalState.items.map((x) => x.value)).toEqual([
      12, 7, 25, 9, 18, 4,
    ])

    // Fixture C: Forward stride 2 (Sum = 55)
    const resC = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
      direction: "forward",
      stride: 2,
      operation: "sum",
    })
    expect(resC.ok).toBe(true)
    if (!resC.ok) throw new Error(resC.message)
    expect(resC.trace.finalState.arrayTraversalState?.visitedIndices).toEqual([
      0, 2, 4,
    ])
    expect(resC.trace.finalState.arrayTraversalState?.visitedValues).toEqual([
      12, 25, 18,
    ])
    expect(resC.trace.finalState.arrayTraversalState?.result).toMatchObject({
      operation: "sum",
      sum: 55,
    })
    expect(resC.trace.finalMetrics.reads).toBe(3)
    expect(resC.trace.finalMetrics.accumulatorAdditions).toBe(3)
    expect(resC.trace.finalMetrics.writes).toBe(0)

    // Fixture D: Reverse stride 2 (Sum = 20)
    const resD = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
      direction: "reverse",
      stride: 2,
      operation: "sum",
    })
    expect(resD.ok).toBe(true)
    if (!resD.ok) throw new Error(resD.message)
    expect(resD.trace.finalState.arrayTraversalState?.visitedIndices).toEqual([
      5, 3, 1,
    ])
    expect(resD.trace.finalState.arrayTraversalState?.visitedValues).toEqual([
      4, 9, 7,
    ])
    expect(resD.trace.finalState.arrayTraversalState?.result).toMatchObject({
      operation: "sum",
      sum: 20,
    })
    expect(resD.trace.finalMetrics.reads).toBe(3)

    // Fixture E: Full sum = 75
    const resE = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
      direction: "forward",
      stride: 1,
      operation: "sum",
    })
    expect(resE.ok).toBe(true)
    if (!resE.ok) throw new Error(resE.message)
    expect(resE.trace.finalState.arrayTraversalState?.result).toMatchObject({
      operation: "sum",
      sum: 75,
    })
    expect(resE.trace.finalMetrics.reads).toBe(6)
    expect(resE.trace.finalMetrics.accumulatorAdditions).toBe(6)

    // Fixture F: Minimum = 4 at index 5, 5 comparisons
    const resF = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
      direction: "forward",
      stride: 1,
      operation: "min",
    })
    expect(resF.ok).toBe(true)
    if (!resF.ok) throw new Error(resF.message)
    expect(resF.trace.finalState.arrayTraversalState?.result).toMatchObject({
      operation: "min",
      minimum: 4,
      minIndex: 5,
    })
    expect(resF.trace.finalMetrics.comparisons).toBe(5)

    // Fixture G: Maximum with negatives = -1 at index 3, 4 comparisons
    const resG = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [-8, -3, -12, -1, -6],
      direction: "forward",
      stride: 1,
      operation: "max",
    })
    expect(resG.ok).toBe(true)
    if (!resG.ok) throw new Error(resG.message)
    expect(resG.trace.finalState.arrayTraversalState?.result).toMatchObject({
      operation: "max",
      maximum: -1,
      maxIndex: 3,
    })
    expect(resG.trace.finalMetrics.comparisons).toBe(4)

    // Fixture H: Average = 12.5, 1 final division
    const resH = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
      direction: "forward",
      stride: 1,
      operation: "average",
    })
    expect(resH.ok).toBe(true)
    if (!resH.ok) throw new Error(resH.message)
    expect(resH.trace.finalState.arrayTraversalState?.result).toMatchObject({
      operation: "average",
      sum: 75,
      count: 6,
      average: 12.5,
    })
    expect(resH.trace.finalMetrics.finalDivisions).toBe(1)

    // Fixture I: Count matching value = 3 matches, 6 comparisons, 6 reads
    const resI = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [...ARRAY_TRAVERSAL_DUPLICATES_VALUES],
      direction: "forward",
      stride: 1,
      operation: "count-matching",
      target: 4,
    })
    expect(resI.ok).toBe(true)
    if (!resI.ok) throw new Error(resI.message)
    expect(resI.trace.finalState.arrayTraversalState?.result).toMatchObject({
      operation: "count-matching",
      target: 4,
      matchCount: 3,
      matchingIndices: [0, 2, 4],
    })
    expect(resI.trace.finalMetrics.comparisons).toBe(6)
    expect(resI.trace.finalMetrics.reads).toBe(6)

    // Fixture J: Empty input across sum / count / min / max / average
    for (const op of ["sum", "count", "min", "max", "average"] as const) {
      const resEmpty = generateExecutionTrace(arrayTraversalAlgorithm, {
        values: [],
        direction: "forward",
        stride: 1,
        operation: op,
      })
      expect(resEmpty.ok).toBe(true)
      if (!resEmpty.ok) throw new Error(resEmpty.message)
      expect(resEmpty.trace.finalMetrics.reads).toBe(0)
      expect(resEmpty.trace.finalMetrics.writes).toBe(0)
      expect(resEmpty.trace.finalMetrics.finalDivisions).toBe(0)
      const r = resEmpty.trace.finalState.arrayTraversalState?.result
      if (op === "sum") expect(r).toMatchObject({ sum: 0 })
      if (op === "count") expect(r).toMatchObject({ count: 0 })
      if (op === "min") expect(r).toMatchObject({ minimum: null, minIndex: null })
      if (op === "max") expect(r).toMatchObject({ maximum: null, maxIndex: null })
      if (op === "average") expect(r).toMatchObject({ average: null })
    }

    // Fixture K: Singleton [42]
    const resKMin = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [42],
      direction: "forward",
      stride: 1,
      operation: "min",
    })
    const resKAvg = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [42],
      direction: "forward",
      stride: 1,
      operation: "average",
    })
    expect(resKMin.ok && resKAvg.ok).toBe(true)
    if (resKMin.ok && resKAvg.ok) {
      expect(resKMin.trace.finalMetrics.reads).toBe(1)
      expect(resKMin.trace.finalMetrics.comparisons).toBe(0)
      expect(resKMin.trace.finalState.arrayTraversalState?.result).toMatchObject({
        minimum: 42,
        minIndex: 0,
      })
      expect(resKAvg.trace.finalState.arrayTraversalState?.result).toMatchObject({
        average: 42,
      })
    }

    // Fixture L: Duplicate minimum encounter-order tie-breaking
    const resLFwd = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [2, 5, 2],
      direction: "forward",
      stride: 1,
      operation: "min",
    })
    const resLRev = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [2, 5, 2],
      direction: "reverse",
      stride: 1,
      operation: "min",
    })
    expect(resLFwd.ok && resLRev.ok).toBe(true)
    if (resLFwd.ok && resLRev.ok) {
      expect(resLFwd.trace.finalState.arrayTraversalState?.result).toMatchObject({
        minimum: 2,
        minIndex: 0,
      })
      expect(resLRev.trace.finalState.arrayTraversalState?.result).toMatchObject({
        minimum: 2,
        minIndex: 2,
      })
    }

    // Fixture M: Large stride > array length
    const resMFwd = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [12, 7, 25],
      direction: "forward",
      stride: 10,
      operation: "visit",
    })
    const resMRev = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [12, 7, 25],
      direction: "reverse",
      stride: 10,
      operation: "visit",
    })
    expect(resMFwd.ok && resMRev.ok).toBe(true)
    if (resMFwd.ok && resMRev.ok) {
      expect(resMFwd.trace.finalState.arrayTraversalState?.visitedIndices).toEqual([0])
      expect(resMRev.trace.finalState.arrayTraversalState?.visitedIndices).toEqual([2])
    }

    // Fixture N: Invalid stride 0 rejected strictly
    const resN = generateExecutionTrace(arrayTraversalAlgorithm, {
      values: [12, 7, 25],
      direction: "forward",
      stride: 0,
      operation: "sum",
    })
    expect(resN.ok).toBe(false)
  })

  it("verifies property invariants, deterministic checkpoint reconstruction, and simulated addresses", () => {
    const addr = computeSimulatedAddress({
      baseAddress: 4096,
      index: 3,
      elementSize: 4,
    })
    expect(addr).toEqual({ decimal: 4108, hex: "0x100C" })

    const schedule = computeTraversalSchedule(16, "forward", 3)
    expect(schedule.visitedCount).toBe(6)
    expect(schedule.skippedCount).toBe(10)

    const rng = createSeededRng(20301)
    const operations: TraversalOperation[] = [
      "visit",
      "sum",
      "count",
      "min",
      "max",
      "average",
      "count-matching",
    ]
    const directions: TraversalDirection[] = ["forward", "reverse"]

    for (let trial = 0; trial < 28; trial++) {
      const length = Math.floor(rng() * 18)
      const values = Array.from(
        { length },
        () => Math.floor(rng() * 201) - 100,
      )
      const stride = 1 + Math.floor(rng() * 5)
      const direction = directions[trial % directions.length]!
      const operation = operations[trial % operations.length]!
      const target = length > 0 ? values[Math.floor(rng() * length)]! : 0

      const traceOutcome = generateExecutionTrace(arrayTraversalAlgorithm, {
        values,
        direction,
        stride,
        operation,
        target,
      })
      expect(traceOutcome.ok).toBe(true)
      if (!traceOutcome.ok) continue

      const trace = traceOutcome.trace
      const ts = trace.finalState.arrayTraversalState!
      const expectedK = length === 0 ? 0 : Math.ceil(length / stride)
      expect(ts.visitedCount).toBe(expectedK)
      expect(trace.finalMetrics.reads).toBe(expectedK)
      expect(trace.finalMetrics.writes).toBe(0)
      expect(trace.finalState.items.map((item) => item.value)).toEqual(values)
      expect(new Set(ts.visitedIndices).size).toBe(expectedK)
      for (let j = 1; j < ts.visitedIndices.length; j++) {
        if (direction === "forward") {
          expect(ts.visitedIndices[j]!).toBeGreaterThan(ts.visitedIndices[j - 1]!)
        } else {
          expect(ts.visitedIndices[j]!).toBeLessThan(ts.visitedIndices[j - 1]!)
        }
      }

      const ref = computeReferenceTraversalResult(
        values,
        direction,
        stride,
        operation,
        target,
      )
      expect(ts.result).toEqual(ref)

      // Mid-trace reconstruction matches forward replay
      if (trace.events.length > 2) {
        const mid = Math.floor(trace.events.length / 2)
        let running = trace.initialState
        for (let s = 0; s <= mid; s++) {
          running = applyUniversalEvent(running, trace.events[s]!)
        }
        const reconstructed = reconstructStateAtStep(
          trace,
          applyUniversalEvent,
          mid,
        )
        expect(reconstructed.state).toEqual(running)
      }
    }
  })
})
