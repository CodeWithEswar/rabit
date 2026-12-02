import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import { buildStructuralRecursionTree } from "../../../structures/recursion/recursion-tree"
import { createSeededRng } from "../../../validation/input-validation"
import { insertionSortAlgorithm } from "../insertion-sort/index"
import {
  computeTheoreticalMergeSortMetrics,
  MERGE_SORT_GUIDED_INPUT,
  MERGE_SORT_STABILITY_INPUT,
  MERGE_SORT_UNEVEN_INPUT,
  mergeSortAlgorithm,
} from "./index"

function runAndVerifyInvariants(values: readonly number[]) {
  const originalCopy = [...values]
  const out = generateExecutionTrace(mergeSortAlgorithm, { values: originalCopy })
  expect(out.ok).toBe(true)
  if (!out.ok) throw new Error(out.message)

  expect(originalCopy).toEqual(values)

  const expectedIds = new Set(values.map((_, idx) => `el-${idx}`))
  let state = out.trace.initialState
  let enteredCount = 0
  let returnedCount = 0

  for (const evt of out.trace.events) {
    state = applyUniversalEvent(state, evt)

    // Memory invariant: current auxiliary slots never negative and match active allocation
    expect(state.currentAuxiliarySlots).toBeGreaterThanOrEqual(0)
    expect(state.peakAuxiliarySlots).toBeGreaterThanOrEqual(state.currentAuxiliarySlots)

    if (evt.type === "recursion.entered") {
      enteredCount += 1
      expect(state.recursionFrames[state.recursionFrames.length - 1]?.id).toBe(
        evt.payload.frameId,
      )
    }
    if (evt.type === "recursion.base_case") {
      // Base cases never allocate merge buffers
      expect(state.mergeState).toBeNull()
      expect(state.currentAuxiliarySlots).toBe(0)
    }
    if (evt.type === "recursion.returned") {
      returnedCount += 1
    }
    if (evt.type === "merge.completed") {
      const { lo, hi, sortedValues } = evt.payload
      expect(sortedValues).toHaveLength(hi - lo)
      for (let i = 1; i < sortedValues.length; i++) {
        expect(sortedValues[i - 1]!).toBeLessThanOrEqual(sortedValues[i]!)
      }
      // Root or full range multiset identity check after merge completion
      if (lo === 0 && hi === values.length) {
        const ids = state.items.map((x) => x.id)
        expect(ids).toHaveLength(values.length)
        expect(new Set(ids)).toEqual(expectedIds)
      }
    }
  }

  expect(enteredCount).toBe(returnedCount)
  expect(state.phase).toBe("completed")
  expect(state.recursionFrames).toHaveLength(0)
  expect(state.activeRecursionFrameId).toBeNull()
  expect(state.mergeState).toBeNull()
  expect(state.currentAuxiliarySlots).toBe(0)
  expect(state.memoryBlocks).toHaveLength(0)

  return { trace: out.trace, finalState: state }
}

describe("Phase 20.1.04 — Merge Sort Production Algorithm", () => {
  it("registers merge-sort in production registry with accurate metadata", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    expect(registry.listProduction().map((a) => a.id)).toContain("merge-sort")
    const def = registry.getProduction("merge-sort")
    expect(def?.complexity.stable).toBe(true)
    expect(def?.complexity.inPlace).toBe(false)
    expect(def?.complexity.recursive).toBe(true)
    expect(def?.complexity.adaptive).toBe(false)
  })

  it("handles all Section 86 correctness fixtures cleanly", () => {
    const fixtures: readonly (readonly number[])[] = [
      [],
      [5],
      [2, 1],
      [1, 2],
      [...MERGE_SORT_GUIDED_INPUT],
      [...MERGE_SORT_UNEVEN_INPUT],
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [3, 3, 3, 3],
      [-5, 0, -2, 4, -1],
      [...MERGE_SORT_STABILITY_INPUT],
    ]

    for (const fixture of fixtures) {
      const { finalState } = runAndVerifyInvariants(fixture)
      expect(finalState.items.map((x) => x.value)).toEqual(
        [...fixture].sort((a, b) => a - b),
      )
    }
  })

  it("preserves exact duplicate identity ordering (stability)", () => {
    const { finalState } = runAndVerifyInvariants([4, 2, 4, 2])
    expect(finalState.items.map((x) => x.value)).toEqual([2, 2, 4, 4])
    expect(finalState.items.map((x) => x.initialIndex)).toEqual([1, 3, 0, 2])
    expect(finalState.items.map((x) => x.id)).toEqual([
      "el-1",
      "el-3",
      "el-0",
      "el-2",
    ])
  })

  it("verifies exact canonical structural, comparison, write, and memory metrics (Section 87)", () => {
    // 1) [38, 27, 43, 3, 9, 82, 10, 15]
    const guided = runAndVerifyInvariants([38, 27, 43, 3, 9, 82, 10, 15]).finalState
    expect(guided.items.map((x) => x.value)).toEqual([3, 9, 10, 15, 27, 38, 43, 82])
    expect(guided.metrics.comparisons).toBe(17)
    expect(guided.metrics.writes).toBe(24)
    expect(guided.metrics.auxiliaryWrites).toBe(24)
    expect(guided.metrics.completedMerges).toBe(7)
    expect(guided.metrics.recursiveCalls).toBe(15)
    expect(guided.metrics.baseCases).toBe(8)
    expect(guided.metrics.maxRecursionDepth).toBe(4)
    expect(guided.peakAuxiliarySlots).toBe(8)

    // 2) [1, 2, 3, 4]
    const sorted4 = runAndVerifyInvariants([1, 2, 3, 4]).finalState
    expect(sorted4.metrics.comparisons).toBe(4)
    expect(sorted4.metrics.writes).toBe(8)
    expect(sorted4.metrics.auxiliaryWrites).toBe(8)
    expect(sorted4.metrics.completedMerges).toBe(3)
    expect(sorted4.metrics.recursiveCalls).toBe(7)

    // 3) [1, 3, 2, 4]
    const cross4 = runAndVerifyInvariants([1, 3, 2, 4]).finalState
    expect(cross4.metrics.comparisons).toBe(5)
    expect(cross4.metrics.writes).toBe(8)
    expect(cross4.metrics.completedMerges).toBe(3)

    // Empty input & single element
    const empty = runAndVerifyInvariants([]).finalState
    expect(empty.metrics.recursiveCalls).toBe(1)
    expect(empty.metrics.baseCases).toBe(1)
    expect(empty.metrics.completedMerges).toBe(0)
    expect(empty.metrics.writes).toBe(0)
    expect(empty.peakAuxiliarySlots).toBe(0)

    // Odd length 7 asymmetric split check
    const uneven = runAndVerifyInvariants([7, 3, 9, 1, 5, 2, 8]).finalState
    expect(uneven.metrics.recursiveCalls).toBe(13) // 2*7 - 1
    expect(uneven.metrics.completedMerges).toBe(6) // 7 - 1
    expect(uneven.metrics.baseCases).toBe(7)
    expect(uneven.peakAuxiliarySlots).toBe(7)
  })

  it("satisfies property-based invariants and agrees with Insertion Sort across 25 random trials", () => {
    const rng = createSeededRng(20104)
    for (let trial = 0; trial < 25; trial++) {
      const len = Math.floor(rng() * 16) + 1
      const values = Array.from({ length: len }, () => Math.floor(rng() * 60) - 20)
      const { finalState } = runAndVerifyInvariants(values)

      expect(finalState.metrics.completedMerges).toBe(len - 1)
      expect(finalState.metrics.recursiveCalls).toBe(2 * len - 1)
      expect(finalState.metrics.baseCases).toBe(len)
      expect(finalState.metrics.writes).toBe(finalState.metrics.auxiliaryWrites)

      const ins = generateExecutionTrace(insertionSortAlgorithm, { values })
      expect(ins.ok).toBe(true)
      if (ins.ok) {
        expect(finalState.items.map((x) => x.value)).toEqual(
          ins.trace.finalState.items.map((x) => x.value),
        )
        // Both are stable: equal element ID order also matches
        expect(finalState.items.map((x) => x.id)).toEqual(
          ins.trace.finalState.items.map((x) => x.id),
        )
      }
    }
  })

  it("reconstructs exact stack frames, active buffers, and pointers on reverse playback & checkpoints", () => {
    const out = generateExecutionTrace(mergeSortAlgorithm, {
      values: [38, 27, 43, 3],
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const controller = new PlaybackController()
    controller.loadTrace(out.trace, applyUniversalEvent)

    const splitStep = out.trace.events.findIndex((e) => e.type === "range.split")
    const allocStep = out.trace.events.findIndex((e) => e.type === "buffer.copied")
    const releaseStep = out.trace.events.findIndex((e) => e.type === "buffer.released")

    controller.seek(splitStep)
    expect(controller.getSnapshot().state?.activeMidpoint).toBe(2)

    controller.seek(allocStep)
    expect(controller.getSnapshot().state?.mergeState).not.toBeNull()
    expect(controller.getSnapshot().state?.currentAuxiliarySlots).toBe(2)

    controller.seek(releaseStep)
    expect(controller.getSnapshot().state?.mergeState).toBeNull()
    expect(controller.getSnapshot().state?.currentAuxiliarySlots).toBe(0)

    controller.stepBackward()
    expect(controller.getSnapshot().state?.mergeState).not.toBeNull()
    expect(controller.getSnapshot().state?.currentAuxiliarySlots).toBe(2)

    // Verify full checkpoint reconstruction equality at every single step
    let seq = out.trace.initialState
    for (let s = 0; s < out.trace.events.length; s++) {
      seq = applyUniversalEvent(seq, out.trace.events[s]!)
      const viaCheckpoint = reconstructStateAtStep(out.trace, applyUniversalEvent, s).state
      expect(viaCheckpoint).toEqual(seq)
    }

    controller.destroy()
  })

  it("builds deterministic structural recursion tree & theoretical counts for n = 16", () => {
    const m = computeTheoreticalMergeSortMetrics(16)
    expect(m.recursiveCalls).toBe(31)
    expect(m.completedMerges).toBe(15)
    expect(m.maxStackFrames).toBe(5)
    expect(m.peakAuxiliarySlots).toBe(16)
    expect(m.mainArrayWrites).toBe(64)
    expect(m.auxiliaryBufferWrites).toBe(64)
    expect(m.bestComparisons).toBe(32)
    expect(m.worstComparisons).toBe(49)

    const nodes = buildStructuralRecursionTree([7, 3, 9, 1, 5, 2, 8])
    const root = nodes["mergeSort:d0:root:[0,7)"]
    expect(root).toBeTruthy()
    expect(root?.mid).toBe(3)
    expect(nodes[root!.childIds[0]!]?.hi).toBe(3)
    expect(nodes[root!.childIds[1]!]?.lo).toBe(3)
    expect(nodes[root!.childIds[1]!]?.hi).toBe(7)
  })
})
