import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  arrayInsertionAlgorithm,
  createDefaultAlgorithmRegistry,
  createSeededRng,
  generateExecutionTrace,
  incorrectLeftToRightShiftDemo,
  reconstructStateAtStep,
  referenceInsertionOracle,
  simulateDynamicGrowthSequence,
} from "../../../index"
import type { ArrayInsertionInput } from "./schema"

describe("Phase 20.3.02 — Array Insertion Production Engine", () => {
  it("registers under arrays category with clean metadata and capacity-aware defaults", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const def = registry.getProduction("array-insertion")
    expect(def).toBeTruthy()
    expect(def?.category).toBe("arrays")
    expect(def?.rendererId).toBe("array-memory")
    expect(def?.supportedRenderers).toEqual(["array-memory", "array-cells"])
  })

  it("satisfies Fixtures A through J cleanly", () => {
    const run = (input: ArrayInsertionInput) =>
      generateExecutionTrace(arrayInsertionAlgorithm, input)

    // Fixture A — Beginning insertion
    const fitBeg = run({
      values: [10, 20, 30, 40, 50],
      capacity: 8,
      insertionIndex: 0,
      insertionValue: 5,
      storageMode: "fixed",
    })
    expect(fitBeg.ok).toBe(true)
    if (fitBeg.ok) {
      const ins = fitBeg.trace.finalState.arrayInsertionState!
      expect(ins.result).toMatchObject({
        status: "inserted",
        updatedArray: [5, 10, 20, 30, 40, 50],
        logicalLength: 6,
        capacity: 8,
      })
      expect(fitBeg.trace.finalMetrics.shifts).toBe(5)
      expect(fitBeg.trace.finalMetrics.reads).toBe(5)
      expect(fitBeg.trace.finalMetrics.writes).toBe(6)
      expect(fitBeg.trace.finalMetrics.lengthUpdates).toBe(1)
    }

    // Fixture B — Middle insertion
    const fitMid = run({
      values: [10, 20, 30, 40, 50],
      capacity: 8,
      insertionIndex: 2,
      insertionValue: 35,
      storageMode: "fixed",
    })
    expect(fitMid.ok).toBe(true)
    if (fitMid.ok) {
      const ins = fitMid.trace.finalState.arrayInsertionState!
      expect(ins.result).toMatchObject({
        status: "inserted",
        updatedArray: [10, 20, 35, 30, 40, 50],
        logicalLength: 6,
        capacity: 8,
      })
      expect(fitMid.trace.finalMetrics.shifts).toBe(3)
      expect(fitMid.trace.finalMetrics.reads).toBe(3)
      expect(fitMid.trace.finalMetrics.writes).toBe(4)
    }

    // Fixture C — End insertion
    const fitEnd = run({
      values: [10, 20, 30, 40, 50],
      capacity: 8,
      insertionIndex: 5,
      insertionValue: 60,
      storageMode: "fixed",
    })
    expect(fitEnd.ok).toBe(true)
    if (fitEnd.ok) {
      const ins = fitEnd.trace.finalState.arrayInsertionState!
      expect(ins.result).toMatchObject({
        status: "inserted",
        updatedArray: [10, 20, 30, 40, 50, 60],
      })
      expect(fitEnd.trace.finalMetrics.shifts).toBe(0)
      expect(fitEnd.trace.finalMetrics.reads).toBe(0)
      expect(fitEnd.trace.finalMetrics.writes).toBe(1)
    }

    // Fixture D — Fixed-capacity overflow
    const overflow = run({
      values: [10, 20, 30],
      capacity: 3,
      insertionIndex: 1,
      insertionValue: 99,
      storageMode: "fixed",
    })
    expect(overflow.ok).toBe(true)
    if (overflow.ok) {
      const ins = overflow.trace.finalState.arrayInsertionState!
      expect(ins.result?.status).toBe("capacity-exceeded")
      expect(ins.result?.updatedArray).toEqual([10, 20, 30])
      expect(overflow.trace.finalMetrics.shifts).toBe(0)
      expect(overflow.trace.finalMetrics.reads).toBe(0)
      expect(overflow.trace.finalMetrics.writes).toBe(0)
      expect(overflow.trace.finalMetrics.allocationCount).toBe(0)
    }

    // Fixture E — Dynamic expansion middle
    const dynMid = run({
      values: [10, 20, 30, 40],
      capacity: 4,
      insertionIndex: 2,
      insertionValue: 25,
      storageMode: "dynamic",
    })
    expect(dynMid.ok).toBe(true)
    if (dynMid.ok) {
      const ins = dynMid.trace.finalState.arrayInsertionState!
      expect(ins.result).toMatchObject({
        status: "inserted",
        updatedArray: [10, 20, 25, 30, 40],
        capacity: 8,
        relocationCopies: 4,
        allocationCount: 1,
      })
      expect(dynMid.trace.finalMetrics.relocationCopies).toBe(4)
      expect(dynMid.trace.finalMetrics.shifts).toBe(2)
      expect(dynMid.trace.finalMetrics.reads).toBe(6)
      expect(dynMid.trace.finalMetrics.writes).toBe(7)
      expect(dynMid.trace.finalMetrics.allocationCount).toBe(1)
      expect(dynMid.trace.finalMetrics.peakStorageSlots).toBe(12)
    }

    // Fixture F — Dynamic append
    const dynAppend = run({
      values: [10, 20, 30, 40],
      capacity: 4,
      insertionIndex: 4,
      insertionValue: 50,
      storageMode: "dynamic",
    })
    expect(dynAppend.ok).toBe(true)
    if (dynAppend.ok) {
      const ins = dynAppend.trace.finalState.arrayInsertionState!
      expect(ins.result).toMatchObject({
        status: "inserted",
        updatedArray: [10, 20, 30, 40, 50],
        capacity: 8,
      })
      expect(dynAppend.trace.finalMetrics.relocationCopies).toBe(4)
      expect(dynAppend.trace.finalMetrics.shifts).toBe(0)
      expect(dynAppend.trace.finalMetrics.reads).toBe(4)
      expect(dynAppend.trace.finalMetrics.writes).toBe(5)
    }

    // Fixture G — Empty dynamic zero-capacity array
    const emptyDyn = run({
      values: [],
      capacity: 0,
      insertionIndex: 0,
      insertionValue: 42,
      storageMode: "dynamic",
    })
    expect(emptyDyn.ok).toBe(true)
    if (emptyDyn.ok) {
      const ins = emptyDyn.trace.finalState.arrayInsertionState!
      expect(ins.result).toMatchObject({
        status: "inserted",
        updatedArray: [42],
        capacity: 1,
      })
      expect(emptyDyn.trace.finalMetrics.allocationCount).toBe(1)
      expect(emptyDyn.trace.finalMetrics.relocationCopies).toBe(0)
      expect(emptyDyn.trace.finalMetrics.reads).toBe(0)
      expect(emptyDyn.trace.finalMetrics.writes).toBe(1)
    }

    // Fixture H — Duplicates preserve stable identity
    const dups = run({
      values: [4, 2, 4],
      capacity: 5,
      insertionIndex: 1,
      insertionValue: 4,
      storageMode: "fixed",
    })
    expect(dups.ok).toBe(true)
    if (dups.ok) {
      const ids = dups.trace.finalState.items.map((item) => item.id)
      expect(ids).toEqual(["el-0", "el-insert-3", "el-1", "el-2"])
    }

    // Fixture I — Invalid insertion index rejected before execution
    const badIndex = run({
      values: [1, 2, 3, 4, 5],
      capacity: 8,
      insertionIndex: 6,
      insertionValue: 99,
      storageMode: "fixed",
    })
    expect(badIndex.ok).toBe(false)

    // Fixture J — Dynamic at configured max capacity 256 cannot expand when 128/128... wait: 128 < 256, test capacity=256 full? Wait max array length is 128, so capacity >= n: when cap=0 fixed fails cleanly
    const zeroFixed = run({
      values: [],
      capacity: 0,
      insertionIndex: 0,
      insertionValue: 42,
      storageMode: "fixed",
    })
    expect(zeroFixed.ok).toBe(true)
    if (zeroFixed.ok) {
      expect(zeroFixed.trace.finalState.arrayInsertionState?.result?.status).toBe(
        "capacity-exceeded",
      )
    }
  })

  it("verifies property invariants against splice oracle, checkpoint reconstruction, incorrect-shift demo, and growth simulator", () => {
    const rng = createSeededRng(20302)
    for (let trial = 0; trial < 35; trial++) {
      const len = trial === 0 ? 0 : 1 + Math.floor(rng() * 14)
      const values = Array.from(
        { length: len },
        () => Math.floor(rng() * 201) - 100,
      )
      const capacity = len + Math.floor(rng() * 5)
      const insertionIndex = Math.floor(rng() * (len + 1))
      const insertionValue = Math.floor(rng() * 201) - 100
      const storageMode = trial % 2 === 0 ? "fixed" : "dynamic"

      const outcome = generateExecutionTrace(arrayInsertionAlgorithm, {
        values,
        capacity,
        insertionIndex,
        insertionValue,
        storageMode,
      })
      expect(outcome.ok).toBe(true)
      if (!outcome.ok) continue

      const ins = outcome.trace.finalState.arrayInsertionState!
      const oracle = referenceInsertionOracle(
        values,
        capacity,
        insertionIndex,
        insertionValue,
        storageMode,
      )
      expect(ins.result?.status).toBe(oracle.status)
      expect(ins.result?.updatedArray).toEqual(oracle.values)
      expect(ins.result?.capacity).toBe(oracle.capacity)

      if (oracle.status === "inserted") {
        const expectedShifts = len - insertionIndex
        const needsExpand = len === capacity && storageMode === "dynamic"
        expect(outcome.trace.finalMetrics.shifts).toBe(expectedShifts)
        expect(outcome.trace.finalMetrics.writes).toBe(
          (needsExpand ? len : 0) + expectedShifts + 1,
        )
        const finalIds = outcome.trace.finalState.items.map((x) => x.id)
        expect(new Set(finalIds).size).toBe(len + 1)
      }

      if (outcome.trace.events.length > 2) {
        const mid = Math.floor(outcome.trace.events.length / 2)
        let running = outcome.trace.initialState
        for (let s = 0; s <= mid; s++) {
          running = applyUniversalEvent(running, outcome.trace.events[s]!)
        }
        const reconstructed = reconstructStateAtStep(
          outcome.trace,
          applyUniversalEvent,
          mid,
        )
        expect(reconstructed.state).toEqual(running)
      }
    }

    // Educational left-to-right comparison preserves nothing and overwrites 40, 50
    const demo = incorrectLeftToRightShiftDemo([10, 20, 30, 40, 50], 2, 35)
    expect(demo.correctFinal).toEqual([10, 20, 35, 30, 40, 50])
    expect(demo.incorrectFinal).toEqual([10, 20, 35, 30, 30, 30])
    expect(demo.overwrittenValues).toEqual([40, 50])

    // Dynamic growth simulation for 17 appends matches amortized formula:
    // capacities 1->2->4->8->16->32 => 32 final cap, 1+2+4+8+16 = 31 copies, 31+17 = 48 writes
    const growth = simulateDynamicGrowthSequence(17)
    expect(growth.finalCapacity).toBe(32)
    expect(growth.totalRelocationCopies).toBe(31)
    expect(growth.totalElementWrites).toBe(48)
    expect(growth.averageWritesPerAppend).toBeCloseTo(48 / 17, 5)
  })
})
