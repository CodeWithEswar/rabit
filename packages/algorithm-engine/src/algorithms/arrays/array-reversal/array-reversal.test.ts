import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  createOccupiedStorage,
  createSeededRng,
  generateExecutionTrace,
  reconstructStateAtStep,
  reverseRangeKernel,
  slotsToLogicalArray,
  swapArraySlots,
  type ExecutionEvent,
  type ExecutionEventDraft,
} from "../../../index"
import { arrayReversalAlgorithm } from "./definition"
import { verifyArrayReversalInvariants } from "./invariants"
import {
  ARRAY_REVERSAL_SCENARIO_PRESETS,
  computeReversalCostEstimate,
} from "./presets"
import { arrayReversalInputSchema, type ArrayReversalInput } from "./schema"

function runReversal(input: ArrayReversalInput) {
  const traceResult = generateExecutionTrace(arrayReversalAlgorithm, input, {
    checkpointInterval: 20,
    seed: 1,
    variant: input.strategy,
  })
  if (!traceResult.ok) {
    throw new Error(`Expected trace to succeed: ${traceResult.message}`)
  }
  const { trace } = traceResult
  const rev = trace.finalState.arrayReversalState
  if (!rev) {
    throw new Error("Expected arrayReversalState on finalState")
  }
  const initialSlots = createOccupiedStorage(
    input.values,
    rev.capacity,
    "el",
  )
  const initialItems = initialSlots
    .slice(0, input.values.length)
    .map((slot) => {
      if (slot.kind !== "occupied") throw new Error("Expected occupied")
      return slot.element
    })
  const finalSlots =
    input.strategy === "out-of-place" ? rev.outputStorage ?? [] : rev.storage

  return {
    trace,
    metrics: trace.finalState.metrics,
    rev,
    initialItems,
    finalSlots,
  }
}

describe("arrayReversalAlgorithm", () => {
  it("registers cleanly in the default algorithm registry", () => {
    const registry = createDefaultAlgorithmRegistry()
    const resolved = registry.resolve("array-reversal")
    expect(resolved?.id).toBe("array-reversal")
    expect(resolved?.category).toBe("arrays")
    expect(resolved?.variants?.map((v) => v.id)).toEqual([
      "iterative",
      "recursive",
      "out-of-place",
    ])
  })

  it("Fixture A: reverses even-length array [10,20,30,40,50,60] in 3 swaps", () => {
    const { metrics, rev, initialItems, finalSlots } = runReversal({
      values: [10, 20, 30, 40, 50, 60],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "full" },
    })
    expect(rev.result?.reversedArray).toEqual([60, 50, 40, 30, 20, 10])
    expect(metrics.swaps).toBe(3)
    expect(metrics.reads).toBe(6)
    expect(metrics.writes).toBe(6)
    expect(metrics.tempAssignments).toBe(3)
    expect(rev.pointersCrossed).toBe(true)
    expect(rev.pointersMet).toBe(false)
    expect(
      verifyArrayReversalInvariants({
        initialItems,
        finalSlots,
        logicalLength: 6,
        capacity: 8,
        start: 0,
        end: 5,
        strategy: "iterative",
        metrics,
      }).allPassed,
    ).toBe(true)
  })

  it("Fixture B: reverses odd-length array [10..70] keeping middle 40 unswapped", () => {
    const { metrics, rev, initialItems, finalSlots } = runReversal({
      values: [10, 20, 30, 40, 50, 60, 70],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "full" },
    })
    expect(rev.result?.reversedArray).toEqual([70, 60, 50, 40, 30, 20, 10])
    expect(metrics.swaps).toBe(3)
    expect(metrics.reads).toBe(6)
    expect(metrics.writes).toBe(6)
    expect(rev.centerIndex).toBe(3)
    expect(rev.pointersMet).toBe(true)
    expect(
      verifyArrayReversalInvariants({
        initialItems,
        finalSlots,
        logicalLength: 7,
        capacity: 8,
        start: 0,
        end: 6,
        strategy: "iterative",
        metrics,
      }).allPassed,
    ).toBe(true)
  })

  it("Fixture C & D: handles empty and single-element arrays with 0 swaps", () => {
    const emptyOut = runReversal({
      values: [],
      capacity: 4,
      strategy: "iterative",
      rangeMode: { kind: "full" },
    })
    expect(emptyOut.rev.result?.reversedArray).toEqual([])
    expect(emptyOut.metrics.swaps).toBe(0)
    expect(emptyOut.metrics.reads).toBe(0)
    expect(emptyOut.metrics.writes).toBe(0)

    const singleOut = runReversal({
      values: [42],
      capacity: 4,
      strategy: "iterative",
      rangeMode: { kind: "full" },
    })
    expect(singleOut.rev.result?.reversedArray).toEqual([42])
    expect(singleOut.metrics.swaps).toBe(0)
    expect(singleOut.rev.centerIndex).toBe(0)
  })

  it("Fixture E: swaps two-element array [10, 20] in 1 swap", () => {
    const { metrics, rev } = runReversal({
      values: [10, 20],
      capacity: 4,
      strategy: "iterative",
      rangeMode: { kind: "full" },
    })
    expect(rev.result?.reversedArray).toEqual([20, 10])
    expect(metrics.swaps).toBe(1)
    expect(metrics.reads).toBe(2)
    expect(metrics.writes).toBe(2)
  })

  it("Fixture F, G & H: partial-range reversal preserves outside elements and supports start == end", () => {
    const partialOut = runReversal({
      values: [10, 20, 30, 40, 50, 60, 70, 80],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "partial", start: 2, end: 5 },
    })
    expect(partialOut.rev.result?.reversedArray).toEqual([
      10, 20, 60, 50, 40, 30, 70, 80,
    ])
    expect(partialOut.metrics.swaps).toBe(2)
    expect(
      verifyArrayReversalInvariants({
        initialItems: partialOut.initialItems,
        finalSlots: partialOut.finalSlots,
        logicalLength: 8,
        capacity: 8,
        start: 2,
        end: 5,
        strategy: "iterative",
        metrics: partialOut.metrics,
      }).allPassed,
    ).toBe(true)

    const oneSlot = runReversal({
      values: [10, 20, 30, 40],
      capacity: 4,
      strategy: "iterative",
      rangeMode: { kind: "partial", start: 2, end: 2 },
    })
    expect(oneSlot.rev.result?.reversedArray).toEqual([10, 20, 30, 40])
    expect(oneSlot.metrics.swaps).toBe(0)
    expect(oneSlot.rev.centerIndex).toBe(2)
  })

  it("Fixture I: rejects invalid partial ranges without silently clamping or swapping endpoints", () => {
    expect(() =>
      arrayReversalInputSchema.parse({
        values: [10, 20, 30],
        capacity: 4,
        strategy: "iterative",
        rangeMode: { kind: "partial", start: 2, end: 1 },
      }),
    ).toThrow()

    expect(() =>
      arrayReversalInputSchema.parse({
        values: [10, 20, 30],
        capacity: 4,
        strategy: "iterative",
        rangeMode: { kind: "partial", start: 0, end: 3 },
      }),
    ).toThrow()

    expect(() =>
      arrayReversalInputSchema.parse({
        values: [],
        capacity: 4,
        strategy: "iterative",
        rangeMode: { kind: "partial", start: 0, end: 0 },
      }),
    ).toThrow()
  })

  it("Fixture J & K: recursive strategy builds real stack frames, pops on unwind, and tracks identity on duplicates", () => {
    const rec = runReversal({
      values: [4, 7, 4, 7, 9],
      capacity: 6,
      strategy: "recursive",
      rangeMode: { kind: "full" },
    })
    expect(rec.rev.result?.reversedArray).toEqual([9, 7, 4, 7, 4])
    expect(rec.metrics.swaps).toBe(2)
    expect(rec.metrics.recursiveCalls).toBe(3)
    expect(rec.metrics.maxRecursionDepth).toBe(3)
    expect(rec.trace.finalState.recursionFrames).toHaveLength(0)

    const midFrame = rec.trace.events.findIndex(
      (ev) => ev.type === "function.base-case",
    )
    expect(midFrame).toBeGreaterThan(0)
    const snapAtBase = reconstructStateAtStep(
      rec.trace,
      applyUniversalEvent,
      midFrame,
    )
    expect(snapAtBase.state.recursionFrames).toHaveLength(3)

    expect(
      verifyArrayReversalInvariants({
        initialItems: rec.initialItems,
        finalSlots: rec.finalSlots,
        logicalLength: 5,
        capacity: 6,
        start: 0,
        end: 4,
        strategy: "recursive",
        metrics: rec.metrics,
      }).allPassed,
    ).toBe(true)
  })

  it("Fixture L: out-of-place reversal preserves input storage A and copies full range into buffer B[C]", () => {
    const out = runReversal({
      values: [10, 20, 30, 40, 50, 60],
      capacity: 8,
      strategy: "out-of-place",
      rangeMode: { kind: "partial", start: 1, end: 4 },
    })
    expect(out.rev.result?.reversedArray).toEqual([10, 50, 40, 30, 20, 60])
    expect(slotsToLogicalArray(out.rev.storage, 6)).toEqual([
      10, 20, 30, 40, 50, 60,
    ])
    expect(out.metrics.writes).toBe(0)
    expect(out.metrics.swaps).toBe(0)
    expect(out.metrics.reads).toBe(6)
    expect(out.metrics.auxiliaryWrites).toBe(6)
    expect(
      verifyArrayReversalInvariants({
        initialItems: out.initialItems,
        finalSlots: out.rev.outputStorage ?? [],
        inputSlotsAfter: out.rev.storage,
        logicalLength: 6,
        capacity: 8,
        start: 1,
        end: 4,
        strategy: "out-of-place",
        metrics: out.metrics,
      }).allPassed,
    ).toBe(true)
  })

  it("Fixture M & Involution: deterministic replay & double reversal restores values and identities", () => {
    const input: ArrayReversalInput = {
      values: [5, -12, 5, 99, 0, -12],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "full" },
    }
    const first = runReversal(input)
    for (let s = 0; s < first.trace.events.length; s++) {
      const reconstructed = reconstructStateAtStep(
        first.trace,
        applyUniversalEvent,
        s,
      )
      expect(reconstructed.state.arrayReversalState?.storage.length).toBe(8)
    }

    // Involution via reusable reverseRangeKernel on live storage slots (preserves item IDs!)
    const slots = createOccupiedStorage(input.values, 8, "el")
    const beforeIds = slots.slice(0, 6).map((s) => (s.kind === "occupied" ? s.element.id : null))
    const noopContext = {
      record: (draft: ExecutionEventDraft) =>
        ({
          ...draft,
          stepIndex: 0,
          timestampMs: 0,
        }) as unknown as ExecutionEvent,
    }
    // Exhaust generator twice to invoke two full reversals sequentially
    for (const _ of reverseRangeKernel({
      slots,
      logicalLength: 6,
      start: 0,
      end: 5,
      strategy: "iterative",
      context: noopContext as never,
    })) {
      void _
    }
    expect(slotsToLogicalArray(slots, 6)).toEqual([-12, 0, 99, 5, -12, 5])
    for (const _ of reverseRangeKernel({
      slots,
      logicalLength: 6,
      start: 0,
      end: 5,
      strategy: "iterative",
      context: noopContext as never,
    })) {
      void _
    }
    expect(slotsToLogicalArray(slots, 6)).toEqual(input.values)
    expect(
      slots.slice(0, 6).map((s) => (s.kind === "occupied" ? s.element.id : null)),
    ).toEqual(beforeIds)

    // Reusable three-reversal rotation test (rotate [1,2,3,4,5] left by k=2 -> [3,4,5,1,2])
    const rotSlots = createOccupiedStorage([1, 2, 3, 4, 5], 5, "rot")
    for (const [s, e] of [
      [0, 1],
      [2, 4],
      [0, 4],
    ] as const) {
      for (const _ of reverseRangeKernel({
        slots: rotSlots,
        logicalLength: 5,
        start: s,
        end: e,
        strategy: "iterative",
        context: noopContext as never,
      })) {
        void _
      }
    }
    expect(slotsToLogicalArray(rotSlots, 5)).toEqual([3, 4, 5, 1, 2])
    expect(swapArraySlots(rotSlots, 0, 0)).toBe(false)
  })

  it("property test: 60 seeded runs match native reverse oracle across all 3 strategies & ranges", () => {
    const rng = createSeededRng(20304)
    const strategies = ["iterative", "recursive", "out-of-place"] as const

    for (let trial = 0; trial < 60; trial++) {
      const n = Math.floor(rng() * 14)
      const cap = n + Math.floor(rng() * 5)
      const values = Array.from(
        { length: n },
        () => Math.floor(rng() * 400) - 200,
      )
      const strategy = strategies[trial % 3]!
      const isPartial = n > 0 && trial % 2 === 1
      let start = 0
      let end = n - 1
      if (isPartial) {
        const a = Math.floor(rng() * n)
        const b = Math.floor(rng() * n)
        start = Math.min(a, b)
        end = Math.max(a, b)
      }

      const input: ArrayReversalInput = {
        values,
        capacity: cap,
        strategy,
        rangeMode: isPartial ? { kind: "partial", start, end } : { kind: "full" },
      }
      const out = runReversal(input)
      const expected = [...values]
      if (n > 0 && end >= start) {
        const sub = expected.slice(start, end + 1).reverse()
        expected.splice(start, end - start + 1, ...sub)
      }

      expect(out.rev.result?.reversedArray).toEqual(expected)
      expect(
        verifyArrayReversalInvariants({
          initialItems: out.initialItems,
          finalSlots: out.finalSlots,
          inputSlotsAfter: out.rev.storage,
          logicalLength: n,
          capacity: cap,
          start,
          end,
          strategy,
          metrics: out.metrics,
        }).allPassed,
      ).toBe(true)
    }
  })

  it("scenario presets and cost estimator agree cleanly", () => {
    for (const preset of ARRAY_REVERSAL_SCENARIO_PRESETS) {
      const out = runReversal({
        values: [...preset.values],
        capacity: preset.capacity,
        strategy: preset.strategy,
        rangeMode: preset.rangeMode,
      })
      const est = computeReversalCostEstimate({
        length: preset.values.length,
        spanLength: out.rev.spanLength,
        strategy: preset.strategy,
        capacity: preset.capacity,
      })
      expect(out.metrics.swaps).toBe(est.swaps)
      expect(out.metrics.reads).toBe(est.reads)
      expect(out.metrics.writes).toBe(est.writes)
    }
  })
})
