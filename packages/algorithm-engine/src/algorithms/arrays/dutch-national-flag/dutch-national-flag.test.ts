import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import { createSeededRng } from "../../../validation/input-validation"
import { quickSortAlgorithm } from "../../sorting/quick-sort/index"
import {
  computeDNFTheoreticalMetrics,
  dutchNationalFlagAlgorithm,
  getDNFPresetInput,
  type DNFInput,
} from "./index"

function runDNF(input: Partial<DNFInput>) {
  const full: DNFInput = {
    mode: input.mode ?? "sort-three-values",
    variant: input.variant ?? "canonical",
    values: input.values ?? [2, 0, 2, 1, 1, 0],
    pivot: input.pivot ?? 1,
  }
  const copy = [...full.values]
  const out = generateExecutionTrace(dutchNationalFlagAlgorithm, {
    ...full,
    values: copy,
  })
  return out
}

describe("Phase 20.3.12 — Dutch National Flag Algorithm", () => {
  it("registers dutch-national-flag with 3 variants, 15 presets, and 7 source languages", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const def = registry.getProduction("dutch-national-flag")
    expect(def).toBeDefined()
    expect(def?.category).toBe("arrays")
    expect(def?.variants?.map((v) => v.id)).toEqual([
      "canonical",
      "counting-overwrite",
      "stable-buckets",
    ])
    expect(def?.supportedPresets).toHaveLength(15)
    expect(def?.sourceCode).toHaveLength(7)
    expect(def?.learning?.docArticleKeys).toEqual([
      "cs.algorithms.arrays.dutch-national-flag",
    ])
    expect(def?.learning?.roadmapNodeIds).toEqual(["csf-dutch-national-flag"])
  })

  it("matches Fixture A classic [2,0,2,1,1,0] trace metrics, swaps, and region boundaries", () => {
    const out = runDNF(getDNFPresetInput("dnf-classic")!)
    expect(out.ok).toBe(true)
    if (!out.ok) throw new Error(out.message)

    const finalDNF = out.trace.finalState.dnfState!
    expect(finalDNF.elements.map((e) => e.value)).toEqual([0, 0, 1, 1, 2, 2])
    expect(finalDNF.low).toBe(2)
    expect(finalDNF.mid).toBe(4)
    expect(finalDNF.high).toBe(3)
    expect(finalDNF.result).toEqual({
      lessRange: { start: 0, endExclusive: 2 },
      equalRange: { start: 2, endExclusive: 4 },
      greaterRange: { start: 4, endExclusive: 6 },
      lessCount: 2,
      equalCount: 2,
      greaterCount: 2,
    })

    const m = finalDNF.metrics
    expect(m.iterations).toBe(6)
    expect(m.totalValueComparisons).toBe(10) // 2*6 - 2
    expect(m.physicalSwaps).toBe(2)
    expect(m.skippedSelfSwaps).toBe(2) // L+G - S = 4 - 2
    expect(m.totalReads).toBe(10) // 6 + 2*2
    expect(m.writes).toBe(4) // 2*2
    expect(m.loopEvaluations).toBe(7) // 6 + 1
    expect(m.remainingUnknown).toBe(0)
  })

  it("demonstrates the [1, 2, 0] mid-advancement counterexample and non-stable [2a, 2b, 0] identity swap", () => {
    const ce = runDNF(getDNFPresetInput("dnf-mid-counterexample")!)
    expect(ce.ok).toBe(true)
    if (!ce.ok) throw new Error(ce.message)
    expect(ce.trace.finalState.dnfState?.elements.map((e) => e.value)).toEqual([0, 1, 2])

    // [2a, 2b, 0] -> [0, 2b, 2a] swaps el-1 (2b) before el-0 (2a)
    const inst = runDNF(getDNFPresetInput("dnf-instability")!)
    expect(inst.ok).toBe(true)
    if (!inst.ok) throw new Error(inst.message)
    const canonicalIds = inst.trace.finalState.dnfState!.elements.map((e) => e.id)
    expect(canonicalIds).toEqual(["dnf-el-2", "dnf-el-1", "dnf-el-0"])

    // Contrast: stable 3-bucket variant preserves 2a before 2b
    const stable = runDNF({
      ...getDNFPresetInput("dnf-instability")!,
      variant: "stable-buckets",
    })
    expect(stable.ok).toBe(true)
    if (!stable.ok) throw new Error(stable.message)
    expect(stable.trace.finalState.dnfState!.elements.map((e) => e.id)).toEqual([
      "dnf-el-2",
      "dnf-el-0",
      "dnf-el-1",
    ])

    // Contrast: counting-overwrite replaces identities with overwrite-* markers
    const counting = runDNF({
      ...getDNFPresetInput("dnf-instability")!,
      variant: "counting-overwrite",
    })
    expect(counting.ok).toBe(true)
    if (!counting.ok) throw new Error(counting.message)
    expect(counting.trace.finalState.dnfState!.elements.map((e) => e.value)).toEqual([
      0, 2, 2,
    ])
    expect(
      counting.trace.finalState.dnfState!.elements.every((e) =>
        e.id.startsWith("overwrite-"),
      ),
    ).toBe(true)
  })

  it("handles signed partitioning, missing categories, absent pivots, empty, and singletons", () => {
    const signed = runDNF(getDNFPresetInput("dnf-generalized-signed")!)
    expect(signed.ok).toBe(true)
    if (!signed.ok) throw new Error(signed.message)
    const sDNF = signed.trace.finalState.dnfState!
    const sVals = sDNF.elements.map((e) => e.value)
    expect(sVals.slice(0, sDNF.low).every((v) => v < 0)).toBe(true)
    expect(sVals.slice(sDNF.low, sDNF.mid).every((v) => v === 0)).toBe(true)
    expect(sVals.slice(sDNF.mid).every((v) => v > 0)).toBe(true)

    const absentPivot = runDNF({
      mode: "partition-around-pivot",
      variant: "canonical",
      values: [-10, 4, 2, 19, -5],
      pivot: 3,
    })
    expect(absentPivot.ok).toBe(true)
    if (!absentPivot.ok) throw new Error(absentPivot.message)
    expect(absentPivot.trace.finalState.dnfState?.result?.equalCount).toBe(0)
    expect(absentPivot.trace.finalState.dnfState?.result?.lessCount).toBe(3)
    expect(absentPivot.trace.finalState.dnfState?.result?.greaterCount).toBe(2)

    const emptyOut = runDNF(getDNFPresetInput("dnf-empty")!)
    expect(emptyOut.ok).toBe(true)
    if (!emptyOut.ok) throw new Error(emptyOut.message)
    const eDNF = emptyOut.trace.finalState.dnfState!
    expect(eDNF.low).toBe(0)
    expect(eDNF.mid).toBe(0)
    expect(eDNF.high).toBe(-1)
    expect(eDNF.metrics.iterations).toBe(0)
    expect(eDNF.metrics.physicalSwaps).toBe(0)
    expect(eDNF.metrics.loopEvaluations).toBe(1)

    const singleton = runDNF(getDNFPresetInput("dnf-singleton-greater")!)
    expect(singleton.ok).toBe(true)
    if (!singleton.ok) throw new Error(singleton.message)
    expect(singleton.trace.finalState.dnfState?.metrics.physicalSwaps).toBe(0)
    expect(singleton.trace.finalState.dnfState?.metrics.skippedSelfSwaps).toBe(1)
    expect(singleton.trace.finalState.dnfState?.high).toBe(-1)
  })

  it("rejects out-of-domain values and non-1 pivots in sort-three-values mode", () => {
    const badValue = runDNF({
      mode: "sort-three-values",
      variant: "canonical",
      values: [0, 1, 3],
      pivot: 1,
    })
    expect(badValue.ok).toBe(false)

    const badPivot = runDNF({
      mode: "sort-three-values",
      variant: "canonical",
      values: [0, 1, 2],
      pivot: 2,
    })
    expect(badPivot.ok).toBe(false)

    const badVariant = runDNF({
      mode: "partition-around-pivot",
      variant: "counting-overwrite",
      values: [-1, 5, 10],
      pivot: 5,
    })
    expect(badVariant.ok).toBe(false)
  })

  it("satisfies invariant and exact theoretical metric laws across 30 seeded random oracle trials", () => {
    const rng = createSeededRng(20312)
    for (let t = 0; t < 30; t++) {
      const restricted = t % 2 === 0
      const len = Math.floor(rng() * 18)
      const values = restricted
        ? Array.from({ length: len }, () => Math.floor(rng() * 3))
        : Array.from({ length: len }, () => Math.floor(rng() * 21) - 10)
      const pivot = restricted ? 1 : Math.floor(rng() * 25) - 12

      const out = runDNF({
        mode: restricted ? "sort-three-values" : "partition-around-pivot",
        variant: "canonical",
        values,
        pivot,
      })
      expect(out.ok).toBe(true)
      if (!out.ok) continue

      const stableOut = runDNF({
        mode: restricted ? "sort-three-values" : "partition-around-pivot",
        variant: "stable-buckets",
        values,
        pivot,
      })
      expect(stableOut.ok).toBe(true)

      const initialIds = new Set(values.map((_, idx) => `dnf-el-${idx}`))
      let st = out.trace.initialState
      for (const evt of out.trace.events) {
        st = applyUniversalEvent(st, evt)
        const dnf = st.dnfState!
        expect(new Set(dnf.elements.map((e) => e.id))).toEqual(initialIds)
        if (evt.type === "dnf.step" || evt.type === "dnf.result") {
          expect(dnf.invariant?.holds).toBe(true)
        }
      }

      const finalDNF = st.dnfState!
      const L = finalDNF.result!.lessCount
      const E = finalDNF.result!.equalCount
      const G = finalDNF.result!.greaterCount
      const theory = computeDNFTheoreticalMetrics(L, E, G)
      const m = finalDNF.metrics

      expect(m.iterations).toBe(theory.iterations)
      expect(m.totalValueComparisons).toBe(theory.valueComparisons)
      expect(m.lowIncrements + m.midIncrements + m.highDecrements).toBe(
        theory.pointerUpdates,
      )
      expect(m.physicalSwaps + m.skippedSelfSwaps).toBe(L + G)
      expect(m.totalReads).toBe(theory.n + 2 * m.physicalSwaps)
      expect(m.writes).toBe(2 * m.physicalSwaps)
      expect(m.loopEvaluations).toBe(theory.loopChecks)

      if (stableOut.ok) {
        // Stable bucket reference produces same region partition sizes
        expect(stableOut.trace.finalState.dnfState?.result).toEqual(finalDNF.result)
        if (restricted) {
          expect(finalDNF.elements.map((e) => e.value)).toEqual(
            [...values].sort((a, b) => a - b),
          )
        }
      }
    }
  })

  it("supports exact checkpoint reconstruction, reverse playback, and Quick Sort three-way parity", () => {
    const out = runDNF(getDNFPresetInput("dnf-mixed")!)
    expect(out.ok).toBe(true)
    if (!out.ok) return

    const controller = new PlaybackController()
    controller.loadTrace(out.trace, applyUniversalEvent)
    controller.jumpToEnd()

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

    const qs = generateExecutionTrace(
      quickSortAlgorithm,
      { values: [5, 5, 2, 5, 8, 5, 1, 5] },
      { variant: "three-way" },
    )
    expect(qs.ok).toBe(true)
    if (qs.ok) {
      expect(qs.trace.finalState.items.map((x) => x.value)).toEqual([
        1, 2, 5, 5, 5, 5, 5, 8,
      ])
    }
  })
})
