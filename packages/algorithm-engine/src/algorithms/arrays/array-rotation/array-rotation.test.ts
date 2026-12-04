import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  computeGcd,
  createDefaultAlgorithmRegistry,
  createOccupiedStorage,
  createSeededRng,
  generateExecutionTrace,
  positiveModulo,
  reconstructStateAtStep,
} from "../../../index"
import { computeRotationCycles } from "./cycle-decomposition"
import { arrayRotationAlgorithm } from "./definition"
import {
  referenceRotateArray,
  verifyArrayRotationInvariants,
} from "./invariants"
import {
  ARRAY_ROTATION_SCENARIO_PRESETS,
  computeRotationCostEstimate,
} from "./presets"
import { arrayRotationInputSchema, type ArrayRotationInput } from "./schema"

function runRotation(input: ArrayRotationInput) {
  const traceResult = generateExecutionTrace(arrayRotationAlgorithm, input, {
    checkpointInterval: 20,
    seed: 1,
    variant: input.strategy,
  })
  if (!traceResult.ok) {
    throw new Error(`Expected trace to succeed: ${traceResult.message}`)
  }
  const { trace } = traceResult
  const rot = trace.finalState.arrayRotationState
  if (!rot) {
    throw new Error("Expected arrayRotationState on finalState")
  }
  const initialSlots = createOccupiedStorage(input.values, rot.capacity, "el")
  const initialItems = initialSlots
    .slice(0, input.values.length)
    .map((slot) => {
      if (slot.kind !== "occupied") throw new Error("Expected occupied")
      return slot.element
    })
  const finalSlots =
    input.strategy === "auxiliary-buffer" && rot.result?.status !== "no-op"
      ? (rot.output ?? [])
      : rot.storage

  return {
    trace,
    metrics: trace.finalState.metrics,
    rot,
    initialItems,
    finalSlots,
  }
}

describe("arrayRotationAlgorithm", () => {
  it("registers cleanly in default registry with all four strategies and renderers", () => {
    const registry = createDefaultAlgorithmRegistry()
    const resolved = registry.resolve("array-rotation")
    expect(resolved?.id).toBe("array-rotation")
    expect(resolved?.category).toBe("arrays")
    expect(resolved?.rendererId).toBe("array-circular")
    expect(resolved?.variants?.map((v) => v.id)).toEqual([
      "reversal",
      "juggling",
      "auxiliary-buffer",
      "repeated-shift",
    ])
  })

  it("Fixture A, B & C: three-reversal left/right and exact parity swap counts", () => {
    const a = runRotation({
      values: [1, 2, 3, 4, 5, 6, 7, 8],
      capacity: 8,
      distance: 3,
      direction: "left",
      strategy: "reversal",
    })
    expect(a.rot.result?.rotatedArray).toEqual([4, 5, 6, 7, 8, 1, 2, 3])
    expect(a.metrics.swaps).toBe(7)
    expect(a.metrics.reads).toBe(14)
    expect(a.metrics.writes).toBe(14)
    expect(a.metrics.pointerUpdates).toBe(14)
    expect(a.metrics.conditionEvaluations).toBe(10)
    expect(a.metrics.reversalPhases).toBe(3)

    const b = runRotation({
      values: [1, 2, 3, 4, 5, 6, 7, 8],
      capacity: 8,
      distance: 3,
      direction: "right",
      strategy: "reversal",
    })
    expect(b.rot.result?.rotatedArray).toEqual([6, 7, 8, 1, 2, 3, 4, 5])
    expect(b.metrics.swaps).toBe(7)

    const c = runRotation({
      values: [1, 2, 3, 4, 5, 6, 7, 8],
      capacity: 8,
      distance: 2,
      direction: "left",
      strategy: "reversal",
    })
    expect(c.rot.result?.rotatedArray).toEqual([3, 4, 5, 6, 7, 8, 1, 2])
    expect(c.metrics.swaps).toBe(8)
    expect(c.metrics.reads).toBe(16)
    expect(c.metrics.writes).toBe(16)
  })

  it("Fixture D: repeated single-position shifting metrics and intermediate state", () => {
    const d = runRotation({
      values: [1, 2, 3, 4, 5],
      capacity: 5,
      distance: 2,
      direction: "left",
      strategy: "repeated-shift",
    })
    expect(d.rot.result?.rotatedArray).toEqual([3, 4, 5, 1, 2])
    expect(d.metrics.shifts).toBe(2)
    expect(d.metrics.reads).toBe(10)
    expect(d.metrics.writes).toBe(10)
    expect(d.metrics.internalMovements).toBe(8)
    expect(d.metrics.wraparoundWrites).toBe(2)
    expect(d.metrics.tempAssignments).toBe(2)
    expect(d.metrics.swaps).toBe(0)
  })

  it("Fixture E, F & N: juggling GCD, coprime cycle, and right-rotation effective left distance", () => {
    const e = runRotation({
      values: [1, 2, 3, 4, 5, 6],
      capacity: 6,
      distance: 2,
      direction: "left",
      strategy: "juggling",
    })
    expect(e.rot.result?.rotatedArray).toEqual([3, 4, 5, 6, 1, 2])
    expect(e.rot.result?.gcd).toBe(2)
    expect(e.rot.result?.cyclesCount).toBe(2)
    expect(e.rot.result?.cycleLength).toBe(3)
    expect(e.metrics.reads).toBe(6)
    expect(e.metrics.writes).toBe(6)
    expect(e.metrics.internalMovements).toBe(4)
    expect(e.metrics.tempAssignments).toBe(2)
    expect(e.metrics.cycleNextCalculations).toBe(6)
    expect(e.metrics.cycleClosureChecks).toBe(6)
    expect(e.metrics.gcdRemainderOperations).toBe(1)

    const coprime = computeRotationCycles(7, 3)
    expect(coprime.gcd).toBe(1)
    expect(coprime.cyclesCount).toBe(1)
    expect(coprime.cycleLength).toBe(7)
    expect(coprime.cycles[0]?.sequence).toEqual([0, 3, 6, 2, 5, 1, 4, 0])

    const nRight = runRotation({
      values: [1, 2, 3, 4, 5, 6],
      capacity: 6,
      distance: 2,
      direction: "right",
      strategy: "juggling",
    })
    expect(nRight.rot.effectiveLeftDistance).toBe(4)
    expect(nRight.rot.result?.rotatedArray).toEqual([5, 6, 1, 2, 3, 4])
    expect(nRight.metrics.gcdRemainderOperations).toBe(2)
  })

  it("Fixture G, H, I, J, K, L & M: normalization, aux-buffer, no-op, duplicates, empty, reserved capacity", () => {
    const g = runRotation({
      values: [1, 2, 3, 4, 5],
      capacity: 5,
      distance: 17,
      direction: "left",
      strategy: "reversal",
    })
    expect(g.rot.normalizedDistance).toBe(2)
    expect(g.rot.result?.rotatedArray).toEqual([3, 4, 5, 1, 2])

    const h = runRotation({
      values: [1, 2, 3, 4, 5],
      capacity: 5,
      distance: -2,
      direction: "left",
      strategy: "reversal",
    })
    expect(h.rot.normalizedDistance).toBe(3)
    expect(h.rot.result?.rotatedArray).toEqual([4, 5, 1, 2, 3])

    const iAux = runRotation({
      values: [1, 2, 3, 4, 5],
      capacity: 8,
      distance: 2,
      direction: "left",
      strategy: "auxiliary-buffer",
    })
    expect(iAux.rot.result?.rotatedArray).toEqual([3, 4, 5, 1, 2])
    expect(iAux.metrics.reads).toBe(5)
    expect(iAux.metrics.outputWrites).toBe(5)
    expect(iAux.metrics.writes).toBe(0)
    expect(iAux.metrics.allocationCount).toBe(1)
    expect(iAux.rot.result?.metrics.outputCapacity).toBe(8)

    const jNoop = runRotation({
      values: [1, 2, 3, 4],
      capacity: 4,
      distance: 8,
      direction: "left",
      strategy: "auxiliary-buffer",
    })
    expect(jNoop.rot.result?.status).toBe("no-op")
    expect(jNoop.metrics.reads).toBe(0)
    expect(jNoop.metrics.writes).toBe(0)
    expect(jNoop.metrics.outputWrites).toBe(0)
    expect(jNoop.metrics.allocationCount).toBe(0)

    const dupOut = runRotation({
      values: [4, 7, 4, 7],
      capacity: 4,
      distance: 1,
      direction: "left",
      strategy: "juggling",
    })
    expect(dupOut.finalSlots.slice(0, 4).map((s) => (s.kind === "occupied" ? s.element.id : null))).toEqual([
      "el-1",
      "el-2",
      "el-3",
      "el-0",
    ])

    const emptyOut = runRotation({
      values: [],
      capacity: 4,
      distance: 100,
      direction: "left",
      strategy: "juggling",
    })
    expect(emptyOut.rot.result?.rotatedArray).toEqual([])
    expect(emptyOut.metrics.reads).toBe(0)
    expect(emptyOut.metrics.gcdRemainderOperations).toBe(0)

    const reserved = runRotation({
      values: [1, 2, 3],
      capacity: 6,
      distance: 1,
      direction: "left",
      strategy: "reversal",
    })
    expect(reserved.finalSlots.slice(0, 3).map((s) => (s.kind === "occupied" ? s.element.value : null))).toEqual([
      2, 3, 1,
    ])
    expect(reserved.finalSlots.slice(3, 6).every((s) => s.kind === "empty")).toBe(true)
  })

  it("validates inputs strictly and avoids modulo by zero", () => {
    expect(() => positiveModulo(10, 0)).toThrow()
    expect(() => computeGcd(-1, 5)).toThrow()
    expect(() =>
      arrayRotationInputSchema.parse({
        values: [1, 2, 3],
        capacity: 2,
        distance: 1,
        direction: "left",
        strategy: "reversal",
      }),
    ).toThrow()
    expect(() =>
      arrayRotationInputSchema.parse({
        values: [1, 2, 3],
        capacity: 4,
        distance: 1.5,
        direction: "left",
        strategy: "reversal",
      }),
    ).toThrow()
  })

  it("property test: 60 seeded runs match oracle & invariants across all 4 strategies plus seeking", () => {
    const rng = createSeededRng(20305)
    const strategies = [
      "reversal",
      "juggling",
      "auxiliary-buffer",
      "repeated-shift",
    ] as const
    const directions = ["left", "right"] as const

    for (let trial = 0; trial < 60; trial++) {
      const n = Math.floor(rng() * 14)
      const cap = n + Math.floor(rng() * 4)
      const values = Array.from(
        { length: n },
        () => Math.floor(rng() * 200) - 100,
      )
      const distance = Math.floor(rng() * 60) - 30
      const strategy = strategies[trial % 4]!
      const direction = directions[trial % 2]!

      const out = runRotation({
        values,
        capacity: cap,
        distance,
        direction,
        strategy,
      })

      const expected = referenceRotateArray(values, distance, direction)
      expect(out.rot.result?.rotatedArray).toEqual(expected)
      expect(
        verifyArrayRotationInvariants({
          initialItems: out.initialItems,
          finalSlots: out.finalSlots,
          inputSlotsAfter: out.rot.storage,
          logicalLength: n,
          capacity: cap,
          distance,
          direction,
          strategy,
          metrics: out.metrics,
        }).allPassed,
      ).toBe(true)

      if (trial < 8) {
        for (let s = 0; s < out.trace.events.length; s++) {
          const snap = reconstructStateAtStep(out.trace, applyUniversalEvent, s)
          expect(snap.state.arrayRotationState?.storage.length).toBe(cap)
        }
      }
    }
  })

  it("scenario presets and cost estimator agree cleanly", () => {
    for (const preset of ARRAY_ROTATION_SCENARIO_PRESETS) {
      const out = runRotation({
        values: [...preset.values],
        capacity: preset.capacity,
        distance: preset.distance,
        direction: preset.direction,
        strategy: preset.strategy,
      })
      const est = computeRotationCostEstimate({
        length: preset.values.length,
        distance: preset.distance,
        direction: preset.direction,
        strategy: preset.strategy,
        capacity: preset.capacity,
      })
      expect(out.metrics.reads).toBe(est.reads)
      expect(out.metrics.writes).toBe(est.writes)
      expect(out.metrics.outputWrites).toBe(est.outputWrites)
      expect(out.metrics.swaps).toBe(est.swaps)
    }
  })
})
