import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  buildValidHeapArray,
  classifyArrayHeapModes,
  createDefaultAlgorithmRegistry,
  createSeededRng,
  generateExecutionTrace,
  generatePresetArray,
  heapHeight,
  heapLastInternalIndex,
  heapLeftChildIndex,
  heapParentIndex,
  heapRightChildIndex,
  mergeSortAlgorithm,
  PlaybackController,
  reconstructStateAtStep,
  validateExecutionTrace,
  verifyHeapProperty,
} from "../../../index"
import {
  HEAP_SORT_DUPLICATE_INPUT,
  HEAP_SORT_GUIDED_INPUT,
  HEAP_SORT_METRIC_FIXTURE_INPUT,
  HEAP_SORT_STABILITY_INPUT,
  heapSortAlgorithm,
} from "./index"

function runHeapSort(values: readonly number[], variant: "max" | "min" = "max", seed = 1337) {
  const res = generateExecutionTrace(
    heapSortAlgorithm,
    { values: [...values] },
    { seed, variant },
  )
  if (!res.ok) {
    throw new Error(`Heap Sort trace generation failed (${res.code}): ${res.message}`)
  }
  return res.trace
}

describe("Phase 20.1.06 — Heap Sort Production Algorithm", () => {
  it("passes all Section 83 correctness fixtures in both max-heap and min-heap modes", () => {
    const registry = createDefaultAlgorithmRegistry()
    expect(registry.listProduction().map((a) => a.id)).toContain("heap-sort")

    const fixtures: readonly (readonly number[])[] = [
      [],
      [5],
      [2, 1],
      [1, 2],
      [42, 17, 68, 9, 35, 81, 23],
      [4, 10, 3, 5, 1],
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [4, 4, 4, 4],
      [-5, 0, -2, 4, -1],
      [2, 2, 1],
    ]

    for (const input of fixtures) {
      const originalSnapshot = [...input]

      const maxTrace = runHeapSort(input, "max")
      expect(validateExecutionTrace(maxTrace)).toEqual({ valid: true, errors: [] })
      expect(input).toEqual(originalSnapshot)
      expect(maxTrace.finalState.items.map((x) => x.value)).toEqual(
        [...input].sort((a, b) => a - b),
      )
      expect(
        maxTrace.finalState.items.map((x) => x.initialIndex).sort((a, b) => a - b),
      ).toEqual(input.map((_, i) => i))

      const minTrace = runHeapSort(input, "min")
      expect(validateExecutionTrace(minTrace)).toEqual({ valid: true, errors: [] })
      expect(minTrace.finalState.items.map((x) => x.value)).toEqual(
        [...input].sort((a, b) => b - a),
      )
      expect(
        minTrace.finalState.items.map((x) => x.initialIndex).sort((a, b) => a - b),
      ).toEqual(input.map((_, i) => i))
    }
  })

  it("matches Section 84 exact construction and total metric fixtures", () => {
    // [4, 10, 3, 5, 1] -> constructed heap [10, 5, 3, 4, 1]
    const f1 = runHeapSort(HEAP_SORT_METRIC_FIXTURE_INPUT, "max")
    const buildDone = f1.events.find((e) => e.type === "heap.build_completed")
    expect(buildDone?.type).toBe("heap.build_completed")
    if (buildDone?.type === "heap.build_completed") {
      expect(buildDone.payload.heapValues).toEqual([10, 5, 3, 4, 1])
      expect(buildDone.payload.constructionComparisons).toBe(6)
      expect(buildDone.payload.constructionSwaps).toBe(2)
    }
    const afterBuild = reconstructStateAtStep(f1, applyUniversalEvent, buildDone!.stepIndex)
    expect(afterBuild.state.metrics.writes).toBe(4)

    expect(f1.finalState.items.map((x) => x.value)).toEqual([1, 3, 4, 5, 10])
    expect(f1.finalState.metrics.comparisons).toBe(12)
    expect(f1.finalState.metrics.swaps).toBe(9)
    expect(f1.finalState.metrics.writes).toBe(18)
    expect(f1.finalState.metrics.rootExtractions).toBe(4)

    // [4, 4, 4, 4]
    const eq = runHeapSort(HEAP_SORT_DUPLICATE_INPUT, "max")
    expect(eq.finalState.items.map((x) => x.value)).toEqual([4, 4, 4, 4])
    expect(eq.finalState.metrics.comparisons).toBe(6)
    expect(eq.finalState.metrics.swaps).toBe(3)
    expect(eq.finalState.metrics.writes).toBe(6)
    expect(eq.finalState.metrics.rootExtractions).toBe(3)
    expect(eq.finalState.heapState?.constructionSwaps).toBe(0)

    // [2, 1]
    const pair = runHeapSort([2, 1], "max")
    expect(pair.finalState.items.map((x) => x.value)).toEqual([1, 2])
    expect(pair.finalState.metrics.comparisons).toBe(1)
    expect(pair.finalState.metrics.swaps).toBe(1)
    expect(pair.finalState.metrics.rootExtractions).toBe(1)
  })

  it("demonstrates Section 64 instability on [2A, 2B, 1] -> [1, 2B, 2A]", () => {
    const trace = runHeapSort(HEAP_SORT_STABILITY_INPUT, "max")
    expect(trace.finalState.items.map((item) => item.value)).toEqual([1, 2, 2])
    expect(trace.finalState.items.map((item) => item.id)).toEqual([
      "el-2",
      "el-1",
      "el-0",
    ])
  })

  it("validates Section 8/44/48 heap index utilities, height, and preset heap invariants", () => {
    expect(heapParentIndex(0)).toBeNull()
    expect(heapParentIndex(2)).toBe(0)
    expect(heapLeftChildIndex(2, 7)).toBe(5)
    expect(heapRightChildIndex(2, 7)).toBe(6)
    expect(heapRightChildIndex(2, 6)).toBeNull()
    expect(heapLastInternalIndex(15)).toBe(6)
    expect(heapHeight(0)).toBeNull()
    expect(heapHeight(1)).toBe(0)
    expect(heapHeight(7)).toBe(2)

    const validMaxPreset = generatePresetArray({
      preset: "valid-max-heap",
      length: 15,
      minValue: 5,
      maxValue: 95,
      seed: 42,
    })
    expect(classifyArrayHeapModes(validMaxPreset).isValidMaxHeap).toBe(true)

    const validMinPreset = generatePresetArray({
      preset: "valid-min-heap",
      length: 15,
      minValue: 5,
      maxValue: 95,
      seed: 42,
    })
    expect(classifyArrayHeapModes(validMinPreset).isValidMinHeap).toBe(true)

    // [90, 70, 40, 15, 30, 55, 10] violates 40 -> 55
    const challengeCheck = verifyHeapProperty([90, 70, 40, 15, 30, 55, 10], 7, "max")
    expect(challengeCheck.valid).toBe(false)
    expect(challengeCheck.violations).toHaveLength(1)
    expect(challengeCheck.violations[0]).toMatchObject({
      parentIndex: 2,
      childIndex: 5,
      parentValue: 40,
      childValue: 55,
    })

    const builtMin = buildValidHeapArray([42, 17, 68, 9, 35, 81, 23], "min")
    expect(verifyHeapProperty(builtMin, builtMin.length, "min").valid).toBe(true)
  })

  it("satisfies Section 85/86 invariants across 25 random trials in both max & min modes and agrees with Merge Sort", () => {
    const rng = createSeededRng(20106)
    for (let trial = 0; trial < 25; trial++) {
      const len = trial === 0 ? 15 : 2 + Math.floor(rng() * 19)
      const values = Array.from({ length: len }, () => -40 + Math.floor(rng() * 91))
      const mergeOutcome = generateExecutionTrace(mergeSortAlgorithm, { values }, { seed: trial })
      expect(mergeOutcome.ok).toBe(true)
      if (!mergeOutcome.ok) continue
      const expectedAsc = mergeOutcome.trace.finalState.items.map((x) => x.value)

      for (const mode of ["max", "min"] as const) {
        const trace = runHeapSort(values, mode, 100 + trial)
        expect(validateExecutionTrace(trace)).toEqual({ valid: true, errors: [] })

        const expected = mode === "max" ? expectedAsc : [...expectedAsc].reverse()
        expect(trace.finalState.items.map((x) => x.value)).toEqual(expected)

        for (const ev of trace.events) {
          if (ev.type === "heap.invariant_checked") {
            expect(ev.payload.report.valid).toBe(true)
          }
          if (ev.type === "heap.children_identified") {
            if (ev.payload.leftIndex !== null) {
              expect(ev.payload.leftIndex).toBeLessThan(ev.payload.heapSize)
            }
            if (ev.payload.rightIndex !== null) {
              expect(ev.payload.rightIndex).toBeLessThan(ev.payload.heapSize)
            }
          }
        }
      }
    }
  })

  it("reconstructs exact step state (heapSize, active tree nodes, suffix, metrics) during forward and backward playback", () => {
    const trace = runHeapSort(HEAP_SORT_GUIDED_INPUT, "max")
    const controller = new PlaybackController()
    controller.loadTrace(trace, applyUniversalEvent)
    controller.jumpToEnd()

    for (let step = trace.events.length - 1; step >= 0; step--) {
      const snap = controller.getSnapshot()
      expect(snap.currentStep).toBe(step)
      const reconstructed = reconstructStateAtStep(trace, applyUniversalEvent, step)
      expect(snap.state).toEqual(reconstructed.state)
      controller.stepBackward()
    }
    expect(controller.getSnapshot().currentStep).toBe(-1)

    const firstBoundaryEvent = trace.events.find((e) => e.type === "heap.boundary_changed")
    expect(firstBoundaryEvent).toBeDefined()
    const afterShrink = reconstructStateAtStep(trace, applyUniversalEvent, firstBoundaryEvent!.stepIndex)
    const beforeShrink = reconstructStateAtStep(
      trace,
      applyUniversalEvent,
      firstBoundaryEvent!.stepIndex - 1,
    )
    expect(afterShrink.state.heapState?.heapSize).toBe(6)
    expect(beforeShrink.state.heapState?.heapSize).toBe(7)
    expect(beforeShrink.state.completedIndices).toEqual([])
  })
})
