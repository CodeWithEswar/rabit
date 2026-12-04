import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { createSeededRng } from "../../../validation/input-validation"
import {
  binarySearchAlgorithm,
  binarySearchReference,
  computeBinarySearchMaxProbes,
  sortValuesAscending,
  verifyBinarySearchInvariants,
  type BinarySearchMode,
} from "./index"

function collectTraceStates(
  values: number[],
  target: number,
  mode: BinarySearchMode,
  implementation: "iterative" | "recursive" = "iterative",
) {
  const res = generateExecutionTrace(binarySearchAlgorithm, {
    values,
    target,
    mode,
    implementation,
  })
  expect(res.ok).toBe(true)
  if (!res.ok) throw new Error(res.message)
  const states = [res.trace.initialState]
  let cursor = res.trace.initialState
  for (const evt of res.trace.events) {
    cursor = applyUniversalEvent(cursor, evt)
    states.push(cursor)
  }
  return { trace: res.trace, states, finalState: cursor }
}

describe("Phase 20.2.02 — Binary Search Engine", () => {
  it("registers binary-search in production searching catalog alongside linear-search and jump-search", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    expect(registry.listProductionByCategory("searching").map((a) => a.id)).toEqual([
      "linear-search",
      "binary-search",
      "jump-search",
      "interpolation-search",
      "exponential-search",
      "fibonacci-search",
      "ternary-search",
      "hash-based-search",
    ])
    const def = registry.getProduction("binary-search")
    expect(def?.complexity.strategy).toBe("divide-and-conquer")
    expect(def?.complexity.recursive).toBe(true)
    expect(def?.sourceCode).toHaveLength(7)
  })

  it("matches all deterministic specification Fixtures A through H", () => {
    // Fixture A: Classic [3,8,12,19,24,31,37,42,56,68], Target 37 -> 6, 4 probes, 7 comparisons
    const fixA = collectTraceStates(
      [3, 8, 12, 19, 24, 31, 37, 42, 56, 68],
      37,
      "standard",
    )
    expect(fixA.finalState.binarySearchState?.result).toEqual({
      mode: "standard",
      found: true,
      index: 6,
    })
    expect(fixA.trace.finalMetrics.probes).toBe(4)
    expect(fixA.trace.finalMetrics.comparisons).toBe(7)
    expect(
      fixA.finalState.binarySearchState?.history.map((h) => h.mid),
    ).toEqual([4, 7, 5, 6])

    // Fixture B: [2,4,4,4,7,9,12], Target 4 across all 6 modes
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 4, "standard").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "standard", found: true, index: 3 })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 4, "first").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "first", found: true, index: 1 })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 4, "last").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "last", found: true, index: 3 })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 4, "all").finalState
        .binarySearchState?.result,
    ).toEqual({
      mode: "all",
      found: true,
      indices: [1, 2, 3],
      firstIndex: 1,
      lastIndex: 3,
    })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 4, "lower-bound").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "lower-bound", insertionIndex: 1 })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 4, "upper-bound").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "upper-bound", insertionIndex: 4 })

    // Fixture C: [2,4,4,4,7,9,12], Target 5 absent
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 5, "standard").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "standard", found: false, index: -1 })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 5, "all").finalState
        .binarySearchState?.result,
    ).toEqual({
      mode: "all",
      found: false,
      indices: [],
      firstIndex: -1,
      lastIndex: -1,
    })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 5, "lower-bound").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "lower-bound", insertionIndex: 4 })
    expect(
      collectTraceStates([2, 4, 4, 4, 7, 9, 12], 5, "upper-bound").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "upper-bound", insertionIndex: 4 })

    // Fixture D: [] empty array
    const emptyStd = collectTraceStates([], 10, "standard")
    expect(emptyStd.trace.finalMetrics.probes).toBe(0)
    expect(emptyStd.finalState.binarySearchState?.result).toEqual({
      mode: "standard",
      found: false,
      index: -1,
    })
    expect(
      collectTraceStates([], 10, "lower-bound").finalState.binarySearchState
        ?.result,
    ).toEqual({ mode: "lower-bound", insertionIndex: 0 })

    // Fixture E: [5,5,5,5,5], Target 5
    expect(
      collectTraceStates([5, 5, 5, 5, 5], 5, "all").finalState.binarySearchState
        ?.result,
    ).toEqual({
      mode: "all",
      found: true,
      indices: [0, 1, 2, 3, 4],
      firstIndex: 0,
      lastIndex: 4,
    })
    expect(
      collectTraceStates([5, 5, 5, 5, 5], 5, "upper-bound").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "upper-bound", insertionIndex: 5 })

    // Fixture F: [-10,-4,0,3,8], Target -4 -> 1, 3 probes, 5 comparisons
    const fixF = collectTraceStates([-10, -4, 0, 3, 8], -4, "standard")
    expect(fixF.finalState.binarySearchState?.result).toEqual({
      mode: "standard",
      found: true,
      index: 1,
    })
    expect(fixF.trace.finalMetrics.probes).toBe(3)
    expect(fixF.trace.finalMetrics.comparisons).toBe(5)

    // Fixture G: [3,7,12], Target 20 -> standard -1, lower/upper 3
    expect(
      collectTraceStates([3, 7, 12], 20, "upper-bound").finalState
        .binarySearchState?.result,
    ).toEqual({ mode: "upper-bound", insertionIndex: 3 })

    // Fixture H: [8,3,12] unsorted -> validation error identifying index 0 (8) > index 1 (3)
    const unsorted = generateExecutionTrace(binarySearchAlgorithm, {
      values: [8, 3, 12],
      target: 3,
      mode: "standard",
      implementation: "iterative",
    })
    expect(unsorted.ok).toBe(false)
    if (!unsorted.ok) {
      expect(unsorted.message).toMatch(/index 0 \(8\) > index 1 \(3\)/)
    }
    expect(sortValuesAscending([8, 3, 12])).toEqual([3, 8, 12])
  })

  it("supports recursive standard Binary Search with call stack frames & rejects unsupported recursive boundary combinations", () => {
    const rec = collectTraceStates(
      [3, 8, 12, 19, 24, 31, 37, 42, 56, 68],
      37,
      "standard",
      "recursive",
    )
    expect(rec.finalState.binarySearchState?.result).toEqual({
      mode: "standard",
      found: true,
      index: 6,
    })
    expect(rec.trace.finalMetrics.recursiveCalls).toBe(4)
    expect(rec.trace.finalMetrics.maxRecursionDepth).toBe(4)
    expect(rec.finalState.recursionFrames).toEqual([])

    // Ensure midpoint step holds active stack frame before unwinding
    const midStep = rec.states.find((s) => s.recursionFrames.length === 4)
    expect(midStep).toBeDefined()

    const badCombo = generateExecutionTrace(binarySearchAlgorithm, {
      values: [1, 2, 3, 4],
      target: 2,
      mode: "first",
      implementation: "recursive",
    })
    expect(badCombo.ok).toBe(false)
  })

  it("satisfies range, probe-bound, and invariant checks across 25 seeded random arrays and checkpoint playback", () => {
    const rng = createSeededRng(20202)
    const modes: BinarySearchMode[] = [
      "standard",
      "first",
      "last",
      "all",
      "lower-bound",
      "upper-bound",
    ]
    for (let trial = 0; trial < 25; trial++) {
      const len = Math.floor(rng() * 24)
      const values = Array.from({ length: len }, () =>
        Math.floor(rng() * 40) - 10,
      ).sort((a, b) => a - b)
      const target =
        len > 0 && rng() > 0.35
          ? values[Math.floor(rng() * len)]!
          : Math.floor(rng() * 60) - 20
      const mode = modes[trial % modes.length]!
      const { trace, states } = collectTraceStates(values, target, mode)
      const report = verifyBinarySearchInvariants(
        values,
        target,
        mode,
        "iterative",
        states,
      )
      expect(report.violations).toEqual([])
      expect(report.ok).toBe(true)

      if (mode !== "all") {
        expect(trace.finalMetrics.probes).toBeLessThanOrEqual(
          computeBinarySearchMaxProbes(len),
        )
      }
      expect(
        binarySearchReference(values, target, mode),
      ).toEqual(states[states.length - 1]!.binarySearchState!.result)
    }

    // Reverse checkpoint reconstruction parity check
    const { trace, states } = collectTraceStates(
      [3, 8, 12, 19, 24, 31, 37, 42, 56, 68],
      37,
      "standard",
    )
    for (let s = 0; s < trace.events.length; s++) {
      const reconstructed = reconstructStateAtStep(trace, applyUniversalEvent, s)
      expect(reconstructed.state.binarySearchState).toEqual(
        states[s + 1]!.binarySearchState,
      )
    }
  })
})
