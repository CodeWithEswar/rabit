import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import {
  PIVOT_STRATEGIES,
  type PivotStrategy,
} from "../../../structures/partition/partition-state"
import { createSeededRng } from "../../../validation/input-validation"
import { mergeSortAlgorithm } from "../merge-sort/index"
import {
  computeTheoreticalQuickSortMetrics,
  QUICK_SORT_CHALLENGE_INPUT,
  QUICK_SORT_DUPLICATE_INPUT,
  QUICK_SORT_GUIDED_INPUT,
  QUICK_SORT_STABILITY_INPUT,
  quickSortAlgorithm,
} from "./index"

function runAndVerifyInvariants(
  values: readonly number[],
  strategy: PivotStrategy = "last",
  seed = 1337,
) {
  const originalCopy = [...values]
  const out = generateExecutionTrace(
    quickSortAlgorithm,
    { values: originalCopy },
    { variant: strategy, seed },
  )
  expect(out.ok).toBe(true)
  if (!out.ok) throw new Error(out.message)

  // Never mutate caller input
  expect(originalCopy).toEqual(values)

  const expectedIds = new Set(values.map((_, idx) => `el-${idx}`))
  const finalizedMap = new Map<number, string>()
  let state = out.trace.initialState
  let enteredCount = 0
  let returnedCount = 0

  for (const evt of out.trace.events) {
    state = applyUniversalEvent(state, evt)

    // Element identity multiset stays intact at every single step
    expect(state.items).toHaveLength(values.length)
    expect(new Set(state.items.map((x) => x.id))).toEqual(expectedIds)

    // Finalized positions are never modified after finalization
    for (const [fIdx, fId] of finalizedMap.entries()) {
      expect(state.items[fIdx]?.id).toBe(fId)
    }

    if (evt.type === "recursion.entered") {
      enteredCount += 1
      expect(state.recursionFrames[state.recursionFrames.length - 1]?.id).toBe(
        evt.payload.frameId,
      )
    }
    if (evt.type === "recursion.returned") {
      returnedCount += 1
    }
    if (evt.type === "pivot.selected") {
      const pState = state.partitionState
      expect(pState).not.toBeNull()
      if (pState) {
        expect(evt.payload.pivotIndex).toBeGreaterThanOrEqual(pState.lo)
        expect(evt.payload.pivotIndex).toBeLessThan(pState.hi)
      }
    }
    if (evt.type === "partition.boundary_moved" || evt.type === "partition.scan_completed") {
      expect(state.lastPartitionInvariant).not.toBeNull()
      if (state.lastPartitionInvariant) {
        expect(state.lastPartitionInvariant.leftPartitionOk).toBe(true)
        expect(state.lastPartitionInvariant.rightPartitionOk).toBe(true)
        expect(state.lastPartitionInvariant.pivotIdentityPreserved).toBe(true)
      }
    }
    if (evt.type === "pivot.finalized") {
      expect(state.lastPartitionInvariant?.pivotExcludedFromChildren).toBe(true)
      expect(state.lastPartitionInvariant?.leftPartitionOk).toBe(true)
      expect(state.lastPartitionInvariant?.rightPartitionOk).toBe(true)
      finalizedMap.set(evt.payload.finalIndex, evt.payload.pivotElementId)

      // Strictly smaller child ranges excluding finalized pivot
      const { leftLo, leftHi, rightLo, rightHi, finalIndex } = evt.payload
      expect(leftHi).toBe(finalIndex)
      expect(rightLo).toBe(finalIndex + 1)
      expect(leftHi - leftLo).toBeLessThan(
        (state.partitionState?.hi ?? rightHi) - (state.partitionState?.lo ?? leftLo),
      )
      expect(rightHi - rightLo).toBeLessThan(
        (state.partitionState?.hi ?? rightHi) - (state.partitionState?.lo ?? leftLo),
      )
    }
  }

  expect(enteredCount).toBe(returnedCount)
  expect(state.phase).toBe("completed")
  expect(state.recursionFrames).toHaveLength(0)
  expect(state.activeRecursionFrameId).toBeNull()
  expect(state.partitionState).toBeNull()
  expect(state.items.map((x) => x.value)).toEqual([...values].sort((a, b) => a - b))

  return { trace: out.trace, finalState: state }
}

describe("Phase 20.1.05 — Quick Sort Production Algorithm", () => {
  it("registers quick-sort in production catalog with accurate metadata, 5 pivot strategies, and 7 source languages", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    expect(registry.listProductionByCategory("sorting").map((a) => a.id)).toEqual([
      "bubble-sort",
      "selection-sort",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
      "heap-sort",
      "counting-sort",
      "radix-sort",
      "bucket-sort",
      "shell-sort",
      "cocktail-shaker-sort",
      "comb-sort",
    ])
    const def = registry.getProduction("quick-sort")
    expect(def).toBeDefined()
    expect(def?.complexity.stable).toBe(false)
    expect(def?.complexity.inPlace).toBe(true)
    expect(def?.complexity.recursive).toBe(true)
    expect(def?.variants?.map((v) => v.id)).toEqual([
      "last",
      "first",
      "middle",
      "random",
      "median-of-three",
      "three-way",
    ])
    expect(def?.sourceCode).toHaveLength(7)
  })

  it("passes all Section 87 correctness fixtures across every supported pivot strategy", () => {
    const fixtures: readonly number[][] = [
      [],
      [5],
      [2, 1],
      [1, 2],
      [...QUICK_SORT_GUIDED_INPUT],
      [...QUICK_SORT_CHALLENGE_INPUT],
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [...QUICK_SORT_DUPLICATE_INPUT],
      [-5, 0, -2, 4, -1],
      [...QUICK_SORT_STABILITY_INPUT],
    ]

    for (const strategy of PIVOT_STRATEGIES) {
      for (const fixture of fixtures) {
        runAndVerifyInvariants(fixture, strategy, 42)
      }
    }
  })

  it("matches Section 88 exact metric fixtures for ascending, challenge, and all-equal inputs", () => {
    // 1) [1, 2, 3, 4, 5] with last-element pivot
    const asc = runAndVerifyInvariants([1, 2, 3, 4, 5], "last")
    expect(asc.finalState.metrics.comparisons).toBe(10)
    expect(asc.finalState.metrics.pivotComparisons).toBe(0)
    expect(asc.finalState.metrics.swaps).toBe(0)
    expect(asc.finalState.metrics.writes).toBe(0)
    expect(asc.finalState.metrics.completedPartitions).toBe(4)
    expect(asc.finalState.metrics.maxRecursionDepth).toBe(5)

    // 2) [8, 3, 7, 2, 5] first partition + full run
    const ch = runAndVerifyInvariants([8, 3, 7, 2, 5], "last")
    const firstPartEvt = ch.trace.events.find(
      (e) => e.type === "partition.completed",
    )
    expect(firstPartEvt?.type).toBe("partition.completed")
    if (firstPartEvt?.type === "partition.completed") {
      expect(firstPartEvt.payload.pivotIndex).toBe(2)
      expect(firstPartEvt.payload.comparisons).toBe(4)
      expect(firstPartEvt.payload.swaps).toBe(3)
      const afterFirstState = reconstructStateAtStep(
        ch.trace,
        applyUniversalEvent,
        firstPartEvt.stepIndex,
      )
      expect(afterFirstState.state.items.map((x) => x.value)).toEqual([
        3, 2, 5, 8, 7,
      ])
    }
    expect(ch.finalState.metrics.comparisons).toBe(6)
    expect(ch.finalState.metrics.swaps).toBe(5)
    expect(ch.finalState.metrics.writes).toBe(10)
    expect(ch.finalState.metrics.completedPartitions).toBe(3)

    // 3) [4, 4, 4, 4] all-equal degeneration
    const eq = runAndVerifyInvariants([4, 4, 4, 4], "last")
    expect(eq.finalState.metrics.comparisons).toBe(6)
    expect(eq.finalState.metrics.swaps).toBe(0)
    expect(eq.finalState.metrics.completedPartitions).toBe(3)
    expect(eq.finalState.metrics.maxRecursionDepth).toBe(4)
  })

  it("demonstrates duplicate-key instability [2A, 2B, 1] -> [1, 2B, 2A] with preserved element identities", () => {
    const { finalState } = runAndVerifyInvariants([2, 2, 1], "last")
    expect(finalState.items.map((item) => item.id)).toEqual([
      "el-2",
      "el-1",
      "el-0",
    ])
  })

  it("validates seeded random reproducibility, median-of-three comparison separation, and first-element relocation", () => {
    const sample = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const r1 = runAndVerifyInvariants(sample, "random", 42)
    const r2 = runAndVerifyInvariants(sample, "random", 42)
    const r3 = runAndVerifyInvariants(sample, "random", 1337)
    expect(r1.trace.events.map((e) => e.type)).toEqual(
      r2.trace.events.map((e) => e.type),
    )
    expect(r1.finalState.metrics).toEqual(r2.finalState.metrics)
    // Different seed changes random pivot trajectory
    expect(r1.finalState.completedPartitions).not.toEqual(
      r3.finalState.completedPartitions,
    )

    // Median-of-three tracks pivot-selection comparisons separately from partition comparisons
    const med = runAndVerifyInvariants([42, 17, 68, 9, 35, 81, 23, 56], "median-of-three")
    expect(med.finalState.metrics.pivotComparisons).toBeGreaterThan(0)
    expect(med.finalState.metrics.comparisons).toBeGreaterThan(0)

    // First-element pivot counts relocation swap
    const first = runAndVerifyInvariants([42, 17, 68], "first")
    expect(first.finalState.metrics.pivotRelocations).toBeGreaterThan(0)
  })

  it("satisfies Section 89 property-based invariants and agrees with Merge Sort across 25 seeded random trials", () => {
    const rng = createSeededRng(202605)
    for (let trial = 0; trial < 25; trial++) {
      const len = Math.floor(rng() * 14) + 1
      const arr = Array.from({ length: len }, () => Math.floor(rng() * 199) - 99)
      const msOut = generateExecutionTrace(mergeSortAlgorithm, { values: arr })
      expect(msOut.ok).toBe(true)
      if (!msOut.ok) continue

      const strategy = PIVOT_STRATEGIES[trial % PIVOT_STRATEGIES.length]!
      const { finalState } = runAndVerifyInvariants(arr, strategy, 42 + trial)
      expect(finalState.items.map((x) => x.value)).toEqual(
        msOut.trace.finalState.items.map((x) => x.value),
      )
    }

    const th16 = computeTheoreticalQuickSortMetrics(16)
    expect(th16.worstComparisons).toBe(120)
    expect(th16.worstStackDepth).toBe(16)
  })

  it("supports exact checkpoint reconstruction and reverse playback parity at every step", () => {
    const out = generateExecutionTrace(
      quickSortAlgorithm,
      { values: [...QUICK_SORT_GUIDED_INPUT] },
      { variant: "median-of-three" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const controller = new PlaybackController()
    controller.loadTrace(out.trace, applyUniversalEvent)
    controller.jumpToEnd()

    // Walk backward every step verifying parity with checkpoint reconstruction
    for (let step = out.trace.events.length - 1; step >= 0; step--) {
      const snap = controller.getSnapshot()
      expect(snap.currentStep).toBe(step)
      const reconstructed = reconstructStateAtStep(
        out.trace,
        applyUniversalEvent,
        step,
      )
      expect(snap.state).toEqual(reconstructed.state)
      controller.stepBackward()
    }
    expect(controller.getSnapshot().currentStep).toBe(-1)
  })

  it("integrates reusable DNF three-way partitioning into Quick Sort to skip equal keys on duplicate-heavy inputs", () => {
    const allEqual = [5, 5, 5, 5, 5, 5, 5, 5]
    const twoWay = runAndVerifyInvariants(allEqual, "last")
    const threeWay = runAndVerifyInvariants(allEqual, "three-way")

    expect(threeWay.finalState.metrics.completedPartitions).toBe(1)
    expect(threeWay.finalState.metrics.maxRecursionDepth).toBe(2)
    expect(threeWay.finalState.metrics.swaps).toBe(0)
    expect(twoWay.finalState.metrics.completedPartitions).toBe(7)
    expect(threeWay.finalState.metrics.comparisons).toBeLessThan(
      twoWay.finalState.metrics.comparisons,
    )

    const dupHeavy = [5, 5, 2, 5, 8, 5, 1, 5]
    const res = runAndVerifyInvariants(dupHeavy, "three-way")
    expect(res.finalState.items.map((x) => x.value)).toEqual([1, 2, 5, 5, 5, 5, 5, 8])
  })
})
