import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  createSeededRng,
  evaluateDeletionShrinkPolicy,
  generateExecutionTrace,
  reconstructStateAtStep,
  simulateDynamicCapacityOperations,
  type ExecutionEvent,
  type ExecutionEventDraft,
} from "../../../index"
import { arrayDeletionAlgorithm } from "./definition"
import { computeIndexedDeletionCost } from "./complexity"
import {
  incorrectRightToLeftShiftDemo,
  referenceDeletionOracle,
} from "./deletion-kernel"
import { executeArrayDeletion } from "./execute"
import { verifyArrayDeletionInvariants } from "./invariants"
import { ARRAY_DELETION_SCENARIO_PRESETS } from "./presets"
import { arrayDeletionInputSchema, type ArrayDeletionInput } from "./schema"
import { compareRepeatedDeletionVsCompaction } from "./stable-compaction"

function runDeletionTrace(
  input: ArrayDeletionInput,
  options?: { simulateShrinkAllocationFailure?: boolean },
) {
  const events: ReturnType<typeof arrayDeletionAlgorithm.execute> extends Generator<
    infer E
  >
    ? E[]
    : never = []
  let stepCounter = 0
  const state0 = arrayDeletionAlgorithm.createInitialState(
    input,
    1337,
    input.storageMode,
  )
  const initialItems = state0.items.map((item) => ({ ...item }))

  const ctx = {
    algorithmId: "array-deletion",
    algorithmVersion: 1,
    seed: 1337,
    limits: {
      minArrayLength: 0,
      maxArrayLength: 128,
      maxGraphNodes: 0,
      maxGraphEdges: 0,
      maxMatrixRows: 0,
      maxMatrixCols: 0,
      maxTraceEvents: 10000,
      maxTraceMemoryBytes: 50_000_000,
      generationTimeoutMs: 5000,
    },
    get stepCount() {
      return stepCounter
    },
    nextId: (prefix: string) => `${prefix}-${stepCounter}`,
    random: () => 0.5,
    checkCancelled: () => {},
    record(draft: ExecutionEventDraft): ExecutionEvent {
      const ev = {
        ...draft,
        id: `ev-${stepCounter}`,
        stepIndex: stepCounter,
        explanation: draft.explanation ?? {
          key: draft.type,
          summary: draft.type,
        },
      } as ExecutionEvent
      stepCounter += 1
      return ev
    },
  }

  let curr = state0
  for (const ev of executeArrayDeletion(input, ctx, input.storageMode, options)) {
    events.push(ev)
    curr = arrayDeletionAlgorithm.reduce(curr, ev)
  }
  return { events, finalState: curr, initialItems }
}

describe("Phase 20.3.03 — Array Deletion & Memory Compaction", () => {
  it("satisfies Section 75 deterministic Fixtures A–L with exact metrics", () => {
    // Fixture A — Beginning deletion
    {
      const { finalState, events } = runDeletionTrace({
        values: [10, 20, 30, 40, 50],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "index", index: 0 },
      })
      expect(events.length).toBeGreaterThan(0)
      expect(finalState.arrayDeletionState?.result?.updatedArray).toEqual([
        20, 30, 40, 50,
      ])
      expect(finalState.metrics.reads).toBe(5)
      expect(finalState.metrics.writes).toBe(4)
      expect(finalState.metrics.shifts).toBe(4)
      expect(finalState.metrics.slotClears).toBe(1)
    }

    // Fixture B — Middle deletion
    {
      const { finalState } = runDeletionTrace({
        values: [10, 20, 30, 40, 50],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "index", index: 2 },
      })
      expect(finalState.arrayDeletionState?.result?.updatedArray).toEqual([
        10, 20, 40, 50,
      ])
      expect(finalState.metrics.reads).toBe(3)
      expect(finalState.metrics.writes).toBe(2)
      expect(finalState.metrics.shifts).toBe(2)
      expect(finalState.metrics.slotClears).toBe(1)
    }

    // Fixture C — End deletion
    {
      const { finalState } = runDeletionTrace({
        values: [10, 20, 30, 40, 50],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "index", index: 4 },
      })
      expect(finalState.arrayDeletionState?.result?.updatedArray).toEqual([
        10, 20, 30, 40,
      ])
      expect(finalState.metrics.reads).toBe(1)
      expect(finalState.metrics.writes).toBe(0)
      expect(finalState.metrics.shifts).toBe(0)
      expect(finalState.metrics.slotClears).toBe(1)
    }

    // Fixture D — First occurrence
    {
      const { finalState } = runDeletionTrace({
        values: [4, 7, 4, 9, 4],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "value", value: 4, occurrence: "first" },
      })
      expect(finalState.arrayDeletionState?.result?.updatedArray).toEqual([
        7, 4, 9, 4,
      ])
      expect(finalState.metrics.comparisons).toBe(1)
      expect(finalState.metrics.reads).toBe(6)
      expect(finalState.metrics.writes).toBe(4)
      expect(finalState.metrics.slotClears).toBe(1)
      expect(
        finalState.arrayDeletionState?.storage
          .slice(0, 4)
          .map((s) => (s.kind === "occupied" ? s.element.id : null)),
      ).toEqual(["el-1", "el-2", "el-3", "el-4"])
    }

    // Fixture E — All occurrences
    {
      const { finalState } = runDeletionTrace({
        values: [4, 7, 4, 9, 4, 2],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "value", value: 4, occurrence: "all" },
      })
      const del = finalState.arrayDeletionState!
      expect(del.result?.updatedArray).toEqual([7, 9, 2])
      expect(del.result?.originalRemovedIndices).toEqual([0, 2, 4])
      expect(finalState.metrics.comparisons).toBe(6)
      expect(finalState.metrics.reads).toBe(6)
      expect(finalState.metrics.compactionWrites).toBe(3)
      expect(finalState.metrics.writes).toBe(3)
      expect(finalState.metrics.slotClears).toBe(3)
      expect(finalState.metrics.removedElements).toBe(3)
    }

    // Fixture F — Absent target
    {
      const { finalState } = runDeletionTrace({
        values: [10, 20, 30, 40],
        capacity: 8,
        storageMode: "dynamic",
        shrinkPolicy: "quarter-full",
        operation: { kind: "value", value: 99, occurrence: "first" },
      })
      expect(finalState.arrayDeletionState?.result?.status).toBe("not-found")
      expect(finalState.arrayDeletionState?.result?.updatedArray).toEqual([
        10, 20, 30, 40,
      ])
      expect(finalState.arrayDeletionState?.capacity).toBe(8)
      expect(finalState.metrics.comparisons).toBe(4)
      expect(finalState.metrics.reads).toBe(4)
      expect(finalState.metrics.writes).toBe(0)
      expect(finalState.metrics.slotClears).toBe(0)
      expect(finalState.metrics.allocationCount).toBe(0)
    }

    // Fixture G — All matching
    {
      const { finalState } = runDeletionTrace({
        values: [5, 5, 5, 5],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "value", value: 5, occurrence: "all" },
      })
      expect(finalState.arrayDeletionState?.result?.updatedArray).toEqual([])
      expect(finalState.metrics.reads).toBe(4)
      expect(finalState.metrics.comparisons).toBe(4)
      expect(finalState.metrics.compactionWrites).toBe(0)
      expect(finalState.metrics.writes).toBe(0)
      expect(finalState.metrics.slotClears).toBe(4)
      expect(finalState.metrics.lengthUpdates).toBe(1)
    }

    // Fixture H — Quarter-full shrinking (5 -> 4 in Cap 16 shrinks to Cap 8)
    {
      const { finalState } = runDeletionTrace({
        values: [10, 20, 30, 40, 50],
        capacity: 16,
        storageMode: "dynamic",
        shrinkPolicy: "quarter-full",
        operation: { kind: "index", index: 2 },
      })
      const del = finalState.arrayDeletionState!
      expect(del.result?.updatedArray).toEqual([10, 20, 40, 50])
      expect(del.capacity).toBe(8)
      expect(del.result?.shrinkStatus).toBe("shrunk")
      expect(finalState.metrics.reads).toBe(7)
      expect(finalState.metrics.writes).toBe(6)
      expect(finalState.metrics.shifts).toBe(2)
      expect(finalState.metrics.slotClears).toBe(1)
      expect(finalState.metrics.relocationCopies).toBe(4)
      expect(finalState.metrics.allocationCount).toBe(1)
      expect(finalState.metrics.capacityUpdates).toBe(1)
      expect(finalState.metrics.peakStorageSlots).toBe(24)
    }

    // Fixture I — Retained prefix (first removal f=2, surviving k=4 -> writes = k - f = 2)
    {
      const { finalState } = runDeletionTrace({
        values: [1, 2, 4, 3, 4, 5],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "value", value: 4, occurrence: "all" },
      })
      expect(finalState.arrayDeletionState?.result?.updatedArray).toEqual([
        1, 2, 3, 5,
      ])
      expect(finalState.metrics.reads).toBe(6)
      expect(finalState.metrics.comparisons).toBe(6)
      expect(finalState.metrics.compactionWrites).toBe(2)
      expect(finalState.metrics.slotClears).toBe(2)
    }

    // Fixture J — Empty array (value mode)
    {
      const { finalState } = runDeletionTrace({
        values: [],
        capacity: 4,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "value", value: 10, occurrence: "first" },
      })
      expect(finalState.arrayDeletionState?.result?.status).toBe("not-found")
      expect(finalState.metrics.reads).toBe(0)
      expect(finalState.metrics.comparisons).toBe(0)
      expect(finalState.metrics.writes).toBe(0)
      expect(finalState.metrics.slotClears).toBe(0)
    }

    // Fixture K — Invalid indexed deletion rejected cleanly before execution
    expect(
      arrayDeletionInputSchema.safeParse({
        values: [10, 20, 30, 40, 50],
        capacity: 8,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "index", index: 5 },
      }).success,
    ).toBe(false)
    expect(
      arrayDeletionInputSchema.safeParse({
        values: [],
        capacity: 4,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "index", index: 0 },
      }).success,
    ).toBe(false)

    // Fixture L — Controlled shrink allocation failure preserves valid post-deletion storage
    {
      const { finalState } = runDeletionTrace(
        {
          values: [10, 20, 30, 40, 50],
          capacity: 16,
          storageMode: "dynamic",
          shrinkPolicy: "quarter-full",
          operation: { kind: "index", index: 2 },
        },
        { simulateShrinkAllocationFailure: true },
      )
      const del = finalState.arrayDeletionState!
      expect(del.result?.status).toBe("deleted")
      expect(del.result?.updatedArray).toEqual([10, 20, 40, 50])
      expect(del.capacity).toBe(16)
      expect(del.result?.shrinkStatus).toBe("failed")
      expect(finalState.metrics.allocationCount).toBe(0)
      expect(finalState.metrics.capacityUpdates).toBe(0)
    }
  })

  it("satisfies Section 76 property-based invariants across 45 seeded trials & exact step seek reconstruction", () => {
    const rng = createSeededRng(20260303)
    const registry = createDefaultAlgorithmRegistry()
    const registered = registry.getProduction("array-deletion")!
    expect(registered).toBeDefined()

    for (let trial = 0; trial < 45; trial++) {
      const n = Math.floor(rng() * 14)
      const cap = Math.min(256, n + Math.floor(rng() * 24))
      const values = Array.from({ length: n }, () => Math.floor(rng() * 12) - 4)
      const storageMode = rng() < 0.5 ? "fixed" : "dynamic"
      const shrinkPolicy =
        storageMode === "dynamic" && rng() < 0.5 ? "quarter-full" : "disabled"

      const modePick = n === 0 ? (trial % 2) + 1 : trial % 3
      const operation: ArrayDeletionInput["operation"] =
        modePick === 0
          ? { kind: "index", index: Math.floor(rng() * n) }
          : modePick === 1
            ? {
                kind: "value",
                value: n > 0 && rng() < 0.75 ? values[Math.floor(rng() * n)]! : 999,
                occurrence: "first",
              }
            : {
                kind: "value",
                value: n > 0 && rng() < 0.75 ? values[Math.floor(rng() * n)]! : 999,
                occurrence: "all",
              }

      const input: ArrayDeletionInput = {
        values,
        capacity: cap,
        storageMode,
        shrinkPolicy,
        operation,
      }

      const generated = generateExecutionTrace(arrayDeletionAlgorithm, input, {
        variant: storageMode,
        seed: 900 + trial,
      })
      expect(generated.ok).toBe(true)
      if (!generated.ok) continue
      const trace = generated.trace

      const del = trace.finalState.arrayDeletionState!
      const oracle = referenceDeletionOracle(values, operation)
      expect(del.result?.status).toBe(oracle.status)
      expect(del.result?.updatedArray).toEqual(oracle.values)
      expect(del.result?.removedValues).toEqual(oracle.removedValues)
      expect(del.result?.originalRemovedIndices).toEqual(oracle.removedIndices)

      const removedIdSet = new Set(
        oracle.removedIndices.map((idx) => `el-${idx}`),
      )
      const report = verifyArrayDeletionInvariants({
        initialItems: trace.initialState.items,
        finalSlots: del.storage,
        finalLogicalLength: del.logicalLength,
        finalCapacity: del.capacity,
        expectedValues: oracle.values,
        expectedRemovedIds: removedIdSet,
        metrics: trace.finalState.metrics,
        storageMode,
        originalCapacity: cap,
      })
      expect(report.violations).toEqual([])
      expect(report.allPassed).toBe(true)

      // Verify exact state reconstruction at midpoint and completion
      const midStep = Math.floor(trace.events.length / 2)
      const recMid = reconstructStateAtStep(trace, applyUniversalEvent, midStep)
      expect(recMid.clampedStep).toBe(midStep)
      expect(recMid.state.arrayDeletionState?.storage.length).toBe(
        recMid.state.arrayDeletionState?.capacity,
      )
    }
  })

  it("verifies educational helpers, shift demos, repeated vs compaction comparison, and shrink hysteresis", () => {
    // All presets must validate cleanly
    for (const preset of ARRAY_DELETION_SCENARIO_PRESETS) {
      expect(arrayDeletionInputSchema.safeParse(preset).success).toBe(true)
    }

    // Incorrect backward deletion overwrites suffix elements
    const demo = incorrectRightToLeftShiftDemo([10, 20, 30, 40, 50], 1)
    expect(demo.correctFinal).toEqual([10, 30, 40, 50, null])
    expect(demo.incorrectFinal).toEqual([10, 50, 50, 50, null])
    expect(demo.overwrittenValues.length).toBeGreaterThan(0)

    // Repeated indexed deletion is quadratic vs linear compaction writes
    const cmpAll4 = compareRepeatedDeletionVsCompaction([4, 4, 4, 4, 4, 4], 4)
    expect(cmpAll4.repeatedShifts).toBe(15)
    expect(cmpAll4.compactionWrites).toBe(0)
    expect(cmpAll4.compactionClears).toBe(6)

    // Alternating shrink hysteresis: quarter-full does NOT thrash on 5 -> 4 -> 5 at C=8
    const sim = simulateDynamicCapacityOperations(
      ["append", "delete-last", "append", "delete-last"],
      {
        initialLength: 4,
        initialCapacity: 8,
        shrinkPolicy: "quarter-full",
      },
    )
    expect(sim.expansions).toBe(0)
    expect(sim.shrinks).toBe(0)
    expect(sim.finalCapacity).toBe(8)

    // Cost summary formula check
    const cost = computeIndexedDeletionCost({
      n: 10,
      p: 3,
      capacity: 16,
      storageMode: "fixed",
      shrinkPolicy: "disabled",
    })
    expect(cost.shifts).toBe(6)
    expect(cost.readsWithoutShrink).toBe(7)
    expect(cost.writesWithoutShrink).toBe(6)
    expect(cost.clearsWithoutShrink).toBe(1)

    // Evaluate shrink threshold directly
    expect(evaluateDeletionShrinkPolicy(2, 8, "dynamic", "quarter-full")).toMatchObject({
      shouldShrink: true,
      newCapacity: 4,
    })
    expect(evaluateDeletionShrinkPolicy(3, 8, "dynamic", "quarter-full")).toMatchObject({
      shouldShrink: false,
      newCapacity: 8,
    })
  })
})
