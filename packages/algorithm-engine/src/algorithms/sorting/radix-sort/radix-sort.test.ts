import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures"
import { PlaybackController } from "../../../playback/playback-controller"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { validateExecutionTrace } from "../../../core/trace-validator"
import {
  RADIX_SORT_ALL_ZEROS_INPUT,
  RADIX_SORT_DEFAULT_INPUT,
  RADIX_SORT_STABILITY_INPUT,
  radixSortAlgorithm,
  radixSortInputSchema,
} from "./index"
import {
  computeRequiredPasses,
  extractDigit,
  formatValueInBase,
} from "../../../structures/radix/radix-state"

function runRadix(values: readonly number[], variant = "base-10", seed = 1337) {
  const outcome = generateExecutionTrace(
    radixSortAlgorithm,
    { values: [...values] },
    { variant, seed, checkpointInterval: 10 },
  )
  if (!outcome.ok) {
    throw new Error(`Radix Sort failed (${outcome.code}): ${outcome.message}`)
  }
  return outcome.trace
}

describe("Phase 20.1.08 — Radix Sort Production Algorithm", () => {
  it("registers cleanly in default production registry", () => {
    const registry = createDefaultAlgorithmRegistry()
    expect(registry.listProduction().map((a) => a.id)).toContain("radix-sort")
    expect(registry.resolve("radix-sort")?.name).toBe("Radix Sort")
  })

  it("extracts digits and pass counts accurately across bases", () => {
    expect(extractDigit(802, 1, 10)).toBe(2)
    expect(extractDigit(802, 10, 10)).toBe(0)
    expect(extractDigit(802, 100, 10)).toBe(8)
    expect(computeRequiredPasses(0, 10)).toBe(0)
    expect(computeRequiredPasses(9, 10)).toBe(1)
    expect(computeRequiredPasses(802, 10)).toBe(3)
    expect(computeRequiredPasses(255, 16)).toBe(2)
    expect(computeRequiredPasses(255, 2)).toBe(8)
    expect(formatValueInBase(42, 2, 6)).toBe("101010")
    expect(formatValueInBase(255, 16, 4)).toBe("00FF")
  })

  it("produces canonical passes & exact operation counters on [170,45,75,90,802,24,2,66] Base 10", () => {
    const trace = runRadix(RADIX_SORT_DEFAULT_INPUT, "base-10")
    expect(validateExecutionTrace(trace)).toEqual({ valid: true, errors: [] })

    const finalState = trace.finalState
    expect(finalState.items.map((x) => x.value)).toEqual([
      2, 24, 45, 66, 75, 90, 170, 802,
    ])

    const passes = finalState.radixState?.completedPasses ?? []
    expect(passes).toHaveLength(3)
    expect(passes[0]!.items.map((x) => x.value)).toEqual([
      170, 90, 802, 2, 24, 45, 75, 66,
    ])
    expect(passes[1]!.items.map((x) => x.value)).toEqual([
      802, 2, 24, 45, 66, 170, 75, 90,
    ])
    expect(passes[2]!.items.map((x) => x.value)).toEqual([
      2, 24, 45, 66, 75, 90, 170, 802,
    ])

    expect(finalState.metrics.maxScanComparisons).toBe(7)
    expect(finalState.metrics.digitExtractions).toBe(48)
    expect(finalState.metrics.frequencyIncrements).toBe(24)
    expect(finalState.metrics.countInitWrites).toBe(30)
    expect(finalState.metrics.prefixUpdates).toBe(27)
    expect(finalState.metrics.cursorDecrements).toBe(24)
    expect(finalState.metrics.outputWrites).toBe(24)
    expect(finalState.metrics.countBufferWrites).toBe(105)
    expect(finalState.metrics.bufferRoleExchanges).toBe(3)
    expect(finalState.metrics.completedDigitPasses).toBe(3)
    expect(finalState.metrics.swaps).toBe(0)
    expect(finalState.metrics.auxiliaryStorageUnits).toBe(26)
  })

  it("handles empty, single-element, and all-zero inputs cleanly with d = 0", () => {
    const emptyTrace = runRadix([])
    expect(emptyTrace.finalState.items).toEqual([])
    expect(emptyTrace.finalState.metrics.maxScanComparisons).toBe(0)

    const singleTrace = runRadix([42])
    expect(singleTrace.finalState.items.map((x) => x.value)).toEqual([42])
    expect(singleTrace.finalState.metrics.maxScanComparisons).toBe(0)

    const zerosTrace = runRadix(RADIX_SORT_ALL_ZEROS_INPUT)
    expect(zerosTrace.finalState.items.map((x) => x.value)).toEqual([0, 0, 0, 0])
    expect(zerosTrace.finalState.metrics.maxScanComparisons).toBe(3)
    expect(zerosTrace.finalState.metrics.digitExtractions).toBe(0)
    expect(zerosTrace.finalState.metrics.outputWrites).toBe(0)
    expect(zerosTrace.finalState.metrics.bufferRoleExchanges).toBe(0)
    expect(zerosTrace.finalState.radixState?.totalPasses).toBe(0)

    const threeZeros = runRadix([0, 0, 0])
    expect(threeZeros.finalState.metrics.maxScanComparisons).toBe(2)
  })

  it("preserves stability across duplicate keys [121, 21, 121, 11, 21, 111]", () => {
    const trace = runRadix(RADIX_SORT_STABILITY_INPUT)
    expect(
      trace.finalState.items.map((x) => `${x.value}#${x.initialIndex}`),
    ).toEqual(["11#3", "21#1", "21#4", "111#5", "121#0", "121#2"])
  })

  it("produces identical final sorted orders across all supported bases (2, 4, 8, 10, 16)", () => {
    const sample = [305, 19, 0, 802, 19, 44, 256, 7]
    for (const base of [2, 4, 8, 10, 16] as const) {
      const trace = runRadix(sample, `base-${base}`)
      expect(trace.finalState.items.map((x) => x.value)).toEqual([
        0, 7, 19, 19, 44, 256, 305, 802,
      ])
    }
  })

  it("supports reversible checkpoint playback forward and backward identically", () => {
    const trace = runRadix(RADIX_SORT_DEFAULT_INPUT, "base-10")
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

  it("rejects negative numbers, decimals, and oversized integers in schema", () => {
    expect(radixSortInputSchema.safeParse({ values: [-1, 5] }).success).toBe(false)
    expect(radixSortInputSchema.safeParse({ values: [1.5, 2] }).success).toBe(false)
    expect(radixSortInputSchema.safeParse({ values: [1_000_000] }).success).toBe(false)
    expect(radixSortInputSchema.safeParse({ values: [0, 999_999] }).success).toBe(true)
  })
})
