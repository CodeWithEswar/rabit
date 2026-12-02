import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { validateExecutionTrace } from "../../../core/trace-validator"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import { createSeededRng } from "../../../validation/input-validation"
import {
  combSort,
  combSortAlgorithm,
  combSortInputSchema,
  computeCombSortedComparisons,
  computePlannedCombGaps,
  validateShrinkFactor,
} from "./index"

function runComb(values: readonly number[], shrinkFactor = 1.3, seed = 1337) {
  const out = generateExecutionTrace(
    combSortAlgorithm,
    { values: [...values], shrinkFactor },
    { seed, checkpointInterval: 8 },
  )
  if (!out.ok) {
    throw new Error(`Comb Sort failed (${out.code}): ${out.message}`)
  }
  return out.trace
}

describe("Phase 20.1.12 — Comb Sort & Sorting Category Completion Audit", () => {
  it("completes all 12 production sorting algorithms in the registry with valid source, complexity, and renderers", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const production = registry.listProductionByCategory("sorting")
    expect(production.map((a) => a.id)).toEqual([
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

    for (const algo of production) {
      expect(algo.category).toBe("sorting")
      expect(algo.sourceCode.length).toBe(7)
      expect(algo.supportedRenderers.length).toBeGreaterThanOrEqual(2)
      expect(algo.metricKeys.length).toBeGreaterThanOrEqual(3)
      expect(algo.complexity.auxiliarySpace).toBeTruthy()
      const testValues = [4, 2, 7, 1, 5]
      const traceOutcome = generateExecutionTrace(algo, { values: testValues })
      expect(traceOutcome.ok, algo.id).toBe(true)
      if (traceOutcome.ok) {
        expect(traceOutcome.trace.finalState.items.map((x) => x.value)).toEqual([
          1, 2, 4, 5, 7,
        ])
      }
    }

    const comb = registry.getProduction("comb-sort")!
    expect(comb.complexity.strategy).toBe("shrinking-gap-exchange")
    expect(comb.complexity.stable).toBe(false)
    expect(comb.complexity.inPlace).toBe(true)
    expect(comb.complexity.adaptive).toBe(false)
    expect(comb.complexity.recursive).toBe(false)
  })

  it("passes all Section 70 correctness fixtures while keeping caller input immutable", () => {
    const fixtures: readonly (readonly number[])[] = [
      [],
      [0],
      [5],
      [2, 1],
      [1, 2],
      [2, 2],
      [3, 2, 1],
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [5, 5, 5, 5],
      [-5, 3, -1, 0, 2],
      [4, 2, 4, 2, 1],
      [2, 3, 4, 5, 6, 7, 8, 1],
    ]

    for (const fixture of fixtures) {
      const copy = [...fixture]
      const trace = runComb(copy)
      expect(copy).toEqual([...fixture])
      expect(trace.finalState.items.map((x) => x.value)).toEqual(
        [...fixture].sort((a, b) => a - b),
      )
      expect(validateExecutionTrace(trace).valid).toBe(true)
    }
  })

  it("matches exact Section 71–74 metric fixtures ([2,1], sorted [1..5], instability [2,2,1], trivial)", () => {
    // Section 71: [2, 1] at 1.3 -> executedGaps [1, 1], cmp=2, swaps=1, writes=2, passes=2, reductions=1, gapOnePasses=2, adj=1, nonAdj=0
    const two = runComb([2, 1], 1.3)
    const tc = two.finalState.combState!
    expect(tc.executedGaps).toEqual([1, 1])
    expect(two.finalState.metrics.comparisons).toBe(2)
    expect(two.finalState.metrics.swaps).toBe(1)
    expect(two.finalState.metrics.writes).toBe(2)
    expect(tc.completedPasses).toBe(2)
    expect(tc.gapReductions).toBe(1)
    expect(tc.completedGapOnePasses).toBe(2)
    expect(tc.adjacentSwaps).toBe(1)
    expect(tc.nonAdjacentSwaps).toBe(0)

    // Section 72: sorted [1, 2, 3, 4, 5] at 1.3 -> gaps [3, 2, 1], cmp 2+3+4=9, swaps=0, passes=3, reductions=3, gapOnePasses=1
    const sorted = runComb([1, 2, 3, 4, 5], 1.3)
    const sc = sorted.finalState.combState!
    expect(sc.executedGaps).toEqual([3, 2, 1])
    expect(sorted.finalState.metrics.comparisons).toBe(9)
    expect(sorted.finalState.metrics.swaps).toBe(0)
    expect(sorted.finalState.metrics.writes).toBe(0)
    expect(sc.completedPasses).toBe(3)
    expect(sc.gapReductions).toBe(3)
    expect(sc.completedGapOnePasses).toBe(1)
    expect(computePlannedCombGaps(12, 1.3)).toEqual([9, 6, 4, 3, 2, 1])
    expect(computeCombSortedComparisons(5, 1.3)).toBe(9)

    // Section 73: instability [2A, 2B, 1] at 1.3 -> executedGaps [2, 1], output [1, 2B, 2A], cmp=3, swaps=1, nonAdj=1, dist=2
    const instab = runComb([2, 2, 1], 1.3)
    const ic = instab.finalState.combState!
    expect(ic.executedGaps).toEqual([2, 1])
    expect(instab.finalState.items.map((x) => `${x.value}@${x.initialIndex}`)).toEqual([
      "1@2",
      "2@1",
      "2@0",
    ])
    expect(instab.finalState.metrics.comparisons).toBe(3)
    expect(instab.finalState.metrics.swaps).toBe(1)
    expect(instab.finalState.metrics.writes).toBe(2)
    expect(ic.completedPasses).toBe(2)
    expect(ic.gapReductions).toBe(2)
    expect(ic.completedGapOnePasses).toBe(1)
    expect(ic.nonAdjacentSwaps).toBe(1)
    expect(ic.totalSwapDistance).toBe(2)

    // Section 74: trivial empty & singleton
    for (const trivial of [[], [42]] as const) {
      const tr = runComb(trivial)
      expect(tr.finalState.metrics.comparisons).toBe(0)
      expect(tr.finalState.metrics.swaps).toBe(0)
      expect(tr.finalState.metrics.writes).toBe(0)
      expect(tr.finalState.combState?.completedPasses).toBe(0)
      expect(tr.finalState.combState?.gapReductions).toBe(0)
      expect(tr.finalState.combState?.completedGapOnePasses).toBe(0)
      expect(tr.finalState.combState?.terminationReason).toBe("trivial-input")
    }
  })

  it("rejects invalid shrink factors and passes property + reversible checkpoint playback tests", () => {
    for (const invalid of [Number.NaN, Infinity, -Infinity, 0, 1, -1.5, 1.05, 2.5]) {
      expect(validateShrinkFactor(invalid).ok).toBe(false)
      expect(combSortInputSchema.safeParse({ values: [3, 1, 2], shrinkFactor: invalid }).success).toBe(false)
    }

    const rng = createSeededRng(20112)
    for (const factor of [1.1, 1.2, 1.3, 1.5, 2.0]) {
      const arr = Array.from({ length: 16 }, () => Math.floor(rng() * 120) - 60)
      const trace = runComb(arr, factor)
      const cs = trace.finalState.combState!
      expect(trace.finalState.items.map((x) => x.value)).toEqual([...arr].sort((a, b) => a - b))
      expect(cs.adjacentSwaps + cs.nonAdjacentSwaps).toBe(trace.finalState.metrics.swaps)
      expect(trace.finalState.metrics.writes).toBe(trace.finalState.metrics.swaps * 2)
      const passCmpSum = cs.passHistory.reduce((s, r) => s + r.comparisons, 0)
      expect(passCmpSum).toBe(trace.finalState.metrics.comparisons)

      const pure = combSort(
        arr.map((value, idx) => ({ id: `el-${idx}`, value, originalIndex: idx })),
        factor,
      )
      expect(pure.map((e) => e.value)).toEqual([...arr].sort((a, b) => a - b))
    }

    // Reverse checkpoint playback on guided 12-item array
    const guided = runComb([8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10], 1.3)
    const controller = new PlaybackController()
    controller.loadTrace(guided)
    controller.jumpToEnd()
    expect(controller.getSnapshot().state?.items.map((i) => i.value)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ])
    const mid = Math.floor(guided.events.length / 2)
    controller.seek(mid)
    const directMid = reconstructStateAtStep(guided, applyUniversalEvent, mid).state
    expect(controller.getSnapshot().state?.combState).toEqual(directMid.combState)
  })
})
