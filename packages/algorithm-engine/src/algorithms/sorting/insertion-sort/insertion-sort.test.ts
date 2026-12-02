import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import { createSeededRng } from "../../../validation/input-validation"
import { bubbleSortAlgorithm } from "../bubble-sort/index"
import { selectionSortAlgorithm } from "../selection-sort/index"
import {
  computeInversionCount,
  computeTheoreticalInsertionSortMetrics,
  INSERTION_SORT_GUIDED_INPUT,
  INSERTION_SORT_NEARLY_SORTED_DEMO,
  INSERTION_SORT_STABILITY_DEMO,
  insertionSortAlgorithm,
} from "./index"

function assertTraceInvariants(values: readonly number[]) {
  const originalCopy = [...values]
  const out = generateExecutionTrace(insertionSortAlgorithm, { values: originalCopy })
  expect(out.ok).toBe(true)
  if (!out.ok) throw new Error(out.message)

  // Original input untouched
  expect(originalCopy).toEqual(values)

  const expectedIds = new Set(values.map((_, idx) => `el-${idx}`))
  let state = out.trace.initialState

  for (const evt of out.trace.events) {
    const prevHole = state.holeIndex
    state = applyUniversalEvent(state, evt)

    // Invariant: no negative array access and hole/heldKey consistency
    if (state.heldKey !== null) {
      expect(state.holeIndex).not.toBeNull()
      const nullIndices = state.slots
        .map((s, idx) => (s === null ? idx : -1))
        .filter((idx) => idx >= 0)
      expect(nullIndices).toEqual([state.holeIndex!])
      expect(state.slots[state.holeIndex!]).toBeNull()
    } else {
      expect(state.holeIndex).toBeNull()
      expect(state.slots.every((s) => s !== null)).toBe(true)
    }

    // Invariant: every element identity exists exactly once across slots + heldKey
    const seenIds: string[] = []
    for (const s of state.slots) {
      if (s !== null) seenIds.push(s.id)
    }
    if (state.heldKey !== null) {
      seenIds.push(state.heldKey.id)
    }
    expect(seenIds).toHaveLength(values.length)
    expect(new Set(seenIds)).toEqual(expectedIds)

    // Invariant: shift moves element into previous hole and moves hole left by 1
    if (evt.type === "element.shift") {
      expect(prevHole).toBe(evt.payload.toIndex)
      expect(evt.payload.toIndex - evt.payload.fromIndex).toBe(1)
      expect(state.holeIndex).toBe(evt.payload.fromIndex)
    }

    // Invariant: completed passes leave a nondecreasing prefix with no holes
    if (evt.type === "pass.completed") {
      expect(state.heldKey).toBeNull()
      expect(state.holeIndex).toBeNull()
      const prefixLen = evt.payload.sortedPrefixLength ?? 0
      for (let k = 1; k < prefixLen; k++) {
        expect(state.slots[k - 1]!.value).toBeLessThanOrEqual(state.slots[k]!.value)
      }
    }
  }

  // Completed execution leaves no heldKey or conceptual hole
  expect(state.phase).toBe("completed")
  expect(state.heldKey).toBeNull()
  expect(state.holeIndex).toBeNull()
  expect(state.slots.every((s) => s !== null)).toBe(true)

  return { trace: out.trace, finalState: state }
}

describe("Phase 20.1.03 Insertion Sort Engine", () => {
  it("registers insertion-sort in the production registry alongside bubble-sort and selection-sort", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const ids = registry.listProduction().map((a) => a.id)
    expect(ids).toContain("bubble-sort")
    expect(ids).toContain("selection-sort")
    expect(ids).toContain("insertion-sort")
    const def = registry.getProduction("insertion-sort")
    expect(def?.complexity.stable).toBe(true)
    expect(def?.complexity.inPlace).toBe(true)
    expect(def?.complexity.adaptive).toBe(true)
    expect(def?.complexity.online).toBe(true)
  })

  it("matches all Section 78 correctness fixtures and invariants cleanly", () => {
    const fixtures: readonly (readonly number[])[] = [
      [],
      [5],
      [2, 1],
      [1, 2],
      [...INSERTION_SORT_GUIDED_INPUT],
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [3, 3, 3, 3],
      [-5, 0, -2, 4, -1],
      [...INSERTION_SORT_STABILITY_DEMO],
      [...INSERTION_SORT_NEARLY_SORTED_DEMO],
    ]

    for (const fixture of fixtures) {
      const { finalState } = assertTraceInvariants(fixture)
      const sorted = finalState.items.map((item) => item.value)
      const expectedSorted = [...fixture].sort((a, b) => a - b)
      expect(sorted).toEqual(expectedSorted)
    }
  })

  it("preserves exact relative order of duplicate values (strict > stability)", () => {
    const { finalState } = assertTraceInvariants([4, 2, 4, 2])
    expect(finalState.items.map((i) => i.value)).toEqual([2, 2, 4, 4])
    // Original indices: 4(0), 2(1), 4(2), 2(3) -> 2(1), 2(3), 4(0), 4(2)
    expect(finalState.items.map((i) => i.initialIndex)).toEqual([1, 3, 0, 2])
    expect(finalState.items.map((i) => i.id)).toEqual(["el-1", "el-3", "el-0", "el-2"])
  })

  it("matches all Section 79 exact metric fixtures", () => {
    // 1) [5, 2, 4, 6, 1, 3]
    const g = assertTraceInvariants([5, 2, 4, 6, 1, 3]).finalState.metrics
    expect(g.comparisons).toBe(12)
    expect(g.shifts).toBe(9)
    expect(g.insertions).toBe(5)
    expect(g.writes).toBe(14)
    expect(g.completedPasses).toBe(5)

    // 2) [1, 2, 3, 4, 5]
    const asc = assertTraceInvariants([1, 2, 3, 4, 5]).finalState.metrics
    expect(asc.comparisons).toBe(4)
    expect(asc.shifts).toBe(0)
    expect(asc.insertions).toBe(4)
    expect(asc.writes).toBe(4)

    // 3) [5, 4, 3, 2, 1]
    const desc = assertTraceInvariants([5, 4, 3, 2, 1]).finalState.metrics
    expect(desc.comparisons).toBe(10)
    expect(desc.shifts).toBe(10)
    expect(desc.insertions).toBe(4)
    expect(desc.writes).toBe(14)

    // 4) [3, 3, 3, 3]
    const eq = assertTraceInvariants([3, 3, 3, 3]).finalState.metrics
    expect(eq.comparisons).toBe(3)
    expect(eq.shifts).toBe(0)
    expect(eq.insertions).toBe(3)
    expect(eq.writes).toBe(3)

    // Edge cases: empty & single-element
    const empty = assertTraceInvariants([]).finalState.metrics
    expect(empty.comparisons).toBe(0)
    expect(empty.shifts).toBe(0)
    expect(empty.insertions).toBe(0)
    expect(empty.writes).toBe(0)

    const single = assertTraceInvariants([5]).finalState.metrics
    expect(single.comparisons).toBe(0)
    expect(single.shifts).toBe(0)
    expect(single.insertions).toBe(0)
    expect(single.writes).toBe(0)
  })

  it("satisfies Section 80 property-based invariants across 30 seeded random arrays", () => {
    const rng = createSeededRng(20103)
    for (let trial = 0; trial < 30; trial++) {
      const len = Math.floor(rng() * 14) + 2
      const values = Array.from({ length: len }, () => Math.floor(rng() * 50) - 20)
      const inversions = computeInversionCount(values)

      const { finalState } = assertTraceInvariants(values)
      const insOut = finalState.items.map((x) => x.value)

      // Exact shift/insertion/write equations
      expect(finalState.metrics.shifts).toBe(inversions)
      expect(finalState.metrics.insertions).toBe(len - 1)
      expect(finalState.metrics.writes).toBe(inversions + (len - 1))
      expect(finalState.metrics.completedPasses).toBe(len - 1)

      // Output agrees with Bubble Sort & Selection Sort
      const bub = generateExecutionTrace(bubbleSortAlgorithm, { values })
      const sel = generateExecutionTrace(selectionSortAlgorithm, { values })
      expect(bub.ok && sel.ok).toBe(true)
      if (bub.ok && sel.ok) {
        expect(insOut).toEqual(bub.trace.finalState.items.map((x) => x.value))
        expect(insOut).toEqual(sel.trace.finalState.items.map((x) => x.value))
      }
    }
  })

  it("supports reversible playback, key/hole restoration, and checkpoint reconstruction equality", () => {
    const out = generateExecutionTrace(insertionSortAlgorithm, {
      values: [5, 2, 4, 6, 1, 3],
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const controller = new PlaybackController()
    controller.loadTrace(out.trace, applyUniversalEvent)

    // Find extraction step, shift step, insertion step
    const extractStep = out.trace.events.findIndex((e) => e.type === "key.extracted")
    const shiftStep = out.trace.events.findIndex((e) => e.type === "element.shift")
    const insertStep = out.trace.events.findIndex((e) => e.type === "key.inserted")
    expect(extractStep).toBeGreaterThan(-1)
    expect(shiftStep).toBeGreaterThan(extractStep)
    expect(insertStep).toBeGreaterThan(shiftStep)

    controller.seek(extractStep)
    expect(controller.getSnapshot().state?.heldKey?.value).toBe(2)
    expect(controller.getSnapshot().state?.holeIndex).toBe(1)

    controller.seek(shiftStep)
    expect(controller.getSnapshot().state?.heldKey?.value).toBe(2)
    expect(controller.getSnapshot().state?.holeIndex).toBe(0)

    controller.seek(insertStep)
    expect(controller.getSnapshot().state?.heldKey).toBeNull()
    expect(controller.getSnapshot().state?.holeIndex).toBeNull()
    expect(controller.getSnapshot().state?.insertionHistory).toHaveLength(1)

    // Reverse step back before insertion
    controller.stepBackward()
    expect(controller.getSnapshot().state?.heldKey?.value).toBe(2)
    expect(controller.getSnapshot().state?.holeIndex).toBe(0)
    expect(controller.getSnapshot().state?.insertionHistory).toHaveLength(0)

    // Checkpoint reconstruction matches full sequential step replay at every step
    let seq = out.trace.initialState
    for (let s = 0; s < out.trace.events.length; s++) {
      seq = applyUniversalEvent(seq, out.trace.events[s]!)
      const viaCheckpoint = reconstructStateAtStep(out.trace, applyUniversalEvent, s).state
      expect(viaCheckpoint).toEqual(seq)
    }

    controller.destroy()
  })

  it("computes theoretical Insertion Sort metrics accurately for n = 16", () => {
    const m = computeTheoreticalInsertionSortMetrics(16)
    expect(m.passes).toBe(15)
    expect(m.bestComparisons).toBe(15)
    expect(m.worstComparisons).toBe(120)
    expect(m.worstShifts).toBe(120)
    expect(m.worstWrites).toBe(135)
    expect(m.maxInversions).toBe(120)
  })
})
