import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  createSeededRng,
  generateExecutionTrace,
  mergeSortAlgorithm,
  PlaybackController,
  reconstructStateAtStep,
  validateCountingRange,
  validateExecutionTrace,
} from "../../../index"
import {
  COUNTING_SORT_DUPLICATE_INPUT,
  COUNTING_SORT_EXCESSIVE_RANGE_DEMO,
  COUNTING_SORT_GUIDED_INPUT,
  COUNTING_SORT_NEGATIVE_INPUT,
  COUNTING_SORT_STABILITY_INPUT,
  countingSortAlgorithm,
} from "./index"

function runCounting(values: readonly number[], seed = 1337) {
  const outcome = generateExecutionTrace(
    countingSortAlgorithm,
    { values: [...values] },
    { seed, variant: "stable-prefix" },
  )
  if (!outcome.ok) {
    throw new Error(`Counting Sort failed (${outcome.code}): ${outcome.message}`)
  }
  return outcome.trace
}

describe("Phase 20.1.07 — Counting Sort Production Algorithm", () => {
  it("passes all Section 76 correctness fixtures with stability and untouched input", () => {
    const registry = createDefaultAlgorithmRegistry()
    expect(registry.listProduction().map((a) => a.id)).toContain("counting-sort")

    const fixtures: readonly (readonly number[])[] = [
      [],
      [5],
      [2, 1],
      [1, 2],
      COUNTING_SORT_GUIDED_INPUT,
      COUNTING_SORT_NEGATIVE_INPUT,
      COUNTING_SORT_DUPLICATE_INPUT,
      [0, 0, 0],
      [-5, -3, -1],
      [5, 4, 3, 2, 1],
      [1, 2, 3, 4, 5],
      [1, 10, 1, 10],
    ]

    for (const input of fixtures) {
      const original = [...input]
      const trace = runCounting(input)
      expect(validateExecutionTrace(trace)).toEqual({ valid: true, errors: [] })
      expect(input).toEqual(original)

      const sortedValues = trace.finalState.items.map((x) => x.value)
      expect(sortedValues).toEqual([...input].sort((a, b) => a - b))

      // Original input stored read-only in countingState.input
      expect(trace.finalState.countingState?.input.map((x) => x.value)).toEqual(original)

      // Verify relative order preserved for every equal key pair
      const finalItems = trace.finalState.items
      for (let i = 1; i < finalItems.length; i++) {
        if (finalItems[i]!.value === finalItems[i - 1]!.value) {
          expect(finalItems[i]!.initialIndex).toBeGreaterThan(finalItems[i - 1]!.initialIndex)
        }
      }
    }
  })

  it("matches Section 77 exact metrics for [4, 2, 2, 8, 3, 3, 1] and [4, 4, 4, 4]", () => {
    const t1 = runCounting(COUNTING_SORT_GUIDED_INPUT)
    const cs1 = t1.finalState.countingState
    expect(cs1?.min).toBe(1)
    expect(cs1?.max).toBe(8)
    expect(cs1?.range).toBe(8)
    expect(cs1?.originalFrequencies).toEqual([1, 2, 2, 1, 0, 0, 0, 1])
    expect(cs1?.completedPrefixSnapshot).toEqual([1, 3, 5, 6, 6, 6, 6, 7])
    expect(t1.finalState.items.map((x) => x.value)).toEqual([1, 2, 2, 3, 3, 4, 8])

    expect(t1.finalMetrics.rangeComparisons).toBe(12)
    expect(t1.finalMetrics.countInitWrites).toBe(8)
    expect(t1.finalMetrics.frequencyIncrements).toBe(7)
    expect(t1.finalMetrics.prefixUpdates).toBe(7)
    expect(t1.finalMetrics.cursorDecrements).toBe(7)
    expect(t1.finalMetrics.outputWrites).toBe(7)
    expect(t1.finalMetrics.countBufferWrites).toBe(29)
    expect(t1.finalMetrics.swaps).toBe(0)
    expect(t1.finalMetrics.writes).toBe(0)
    expect(t1.finalMetrics.auxiliaryStorageUnits).toBe(15)

    // All equal [4, 4, 4, 4]
    const eq = runCounting(COUNTING_SORT_DUPLICATE_INPUT)
    expect(eq.finalMetrics.rangeComparisons).toBe(6)
    expect(eq.finalMetrics.countInitWrites).toBe(1)
    expect(eq.finalMetrics.frequencyIncrements).toBe(4)
    expect(eq.finalMetrics.prefixUpdates).toBe(0)
    expect(eq.finalMetrics.cursorDecrements).toBe(4)
    expect(eq.finalMetrics.outputWrites).toBe(4)
    expect(eq.finalMetrics.countBufferWrites).toBe(9)
    expect(eq.finalMetrics.swaps).toBe(0)
    expect(eq.finalMetrics.writes).toBe(0)
    expect(eq.finalMetrics.auxiliaryStorageUnits).toBe(5)
  })

  it("verifies Section 63 duplicate identity stability on [2A, 1A, 2B, 1B, 2C]", () => {
    const trace = runCounting(COUNTING_SORT_STABILITY_INPUT)
    expect(trace.finalState.items.map((x) => x.value)).toEqual([1, 1, 2, 2, 2])
    expect(trace.finalState.items.map((x) => x.id)).toEqual([
      "el-1",
      "el-3",
      "el-0",
      "el-2",
      "el-4",
    ])
  })

  it("rejects Section 78 unsafe inputs and excessive ranges before allocating count buffers", () => {
    expect(validateCountingRange([1.5, 2]).ok).toBe(false)
    expect(validateCountingRange([Number.NaN]).ok).toBe(false)
    expect(validateCountingRange([Number.POSITIVE_INFINITY]).ok).toBe(false)
    expect(validateCountingRange([...COUNTING_SORT_EXCESSIVE_RANGE_DEMO]).ok).toBe(false)

    const excessive = generateExecutionTrace(
      countingSortAlgorithm,
      { values: [...COUNTING_SORT_EXCESSIVE_RANGE_DEMO] },
    )
    expect(excessive.ok).toBe(false)

    const decimals = generateExecutionTrace(
      countingSortAlgorithm,
      { values: [1.5, 2] },
    )
    expect(decimals.ok).toBe(false)

    // Empty array allocates zero count slots
    const emptyTrace = runCounting([])
    expect(emptyTrace.finalMetrics.auxiliaryStorageUnits).toBe(0)
    expect(emptyTrace.finalMetrics.countInitWrites).toBe(0)
  })

  it("satisfies Section 79 property-based invariants across 25 random trials and agrees with Merge Sort", () => {
    const rng = createSeededRng(20107)
    for (let trial = 0; trial < 25; trial++) {
      const len = 2 + Math.floor(rng() * 19)
      const values = Array.from({ length: len }, () => -20 + Math.floor(rng() * 51))
      const mergeOutcome = generateExecutionTrace(mergeSortAlgorithm, { values }, { seed: trial })
      expect(mergeOutcome.ok).toBe(true)
      if (!mergeOutcome.ok) continue

      const trace = runCounting(values, 200 + trial)
      expect(validateExecutionTrace(trace)).toEqual({ valid: true, errors: [] })
      expect(trace.finalState.items.map((x) => x.value)).toEqual(
        mergeOutcome.trace.finalState.items.map((x) => x.value),
      )

      // Strict stability across equal values
      const items = trace.finalState.items
      for (let i = 1; i < items.length; i++) {
        if (items[i]!.value === items[i - 1]!.value) {
          expect(items[i]!.initialIndex).toBeGreaterThan(items[i - 1]!.initialIndex)
        }
      }
      for (const ev of trace.events) {
        if (ev.type === "counting.invariant_checked") {
          expect(ev.payload.report.valid).toBe(true)
        }
      }
    }
  })

  it("reconstructs exact step state (counts, intervals, output slots, metrics) during reverse playback", () => {
    const trace = runCounting(COUNTING_SORT_NEGATIVE_INPUT)
    const controller = new PlaybackController()
    controller.loadTrace(trace, applyUniversalEvent)
    controller.jumpToEnd()

    for (let step = trace.events.length - 1; step >= 0; step--) {
      const snap = controller.getSnapshot()
      expect(snap.currentStep).toBe(step)
      const rebuilt = reconstructStateAtStep(trace, applyUniversalEvent, step)
      expect(snap.state).toEqual(rebuilt.state)
      controller.stepBackward()
    }
    expect(controller.getSnapshot().currentStep).toBe(-1)
  })
})
