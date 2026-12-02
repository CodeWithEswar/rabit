import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { validateExecutionTrace } from "../../../core/trace-validator"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { PlaybackController } from "../../../playback/playback-controller"
import { createSeededRng } from "../../../validation/input-validation"
import { bubbleSortAlgorithm, countInversions } from "../bubble-sort/index"
import {
  cocktailShakerSort,
  cocktailShakerSortAlgorithm,
  cocktailSortInputSchema,
  computeTheoreticalCocktailMetrics,
  verifyCocktailStability,
} from "./index"

function runCocktail(values: readonly number[], seed = 1337) {
  const out = generateExecutionTrace(
    cocktailShakerSortAlgorithm,
    { values: [...values] },
    { seed, checkpointInterval: 8 },
  )
  if (!out.ok) {
    throw new Error(`Cocktail Shaker Sort failed (${out.code}): ${out.message}`)
  }
  return out.trace
}

describe("Phase 20.1.11 — Cocktail Shaker Sort Production Algorithm", () => {
  it("registers cocktail-shaker-sort in production registry with accurate metadata", () => {
    const registry = createDefaultAlgorithmRegistry()
    expect(registry.listProduction().map((a) => a.id)).toContain(
      "cocktail-shaker-sort",
    )
    const def = registry.getProduction("cocktail-shaker-sort")!
    expect(def).toBeDefined()
    expect(def.name).toBe("Cocktail Shaker Sort")
    expect(def.category).toBe("sorting")
    expect(def.difficulty).toBe("beginner")
    expect(def.complexity.strategy).toBe("bidirectional-adjacent-exchange")
    expect(def.complexity.stable).toBe(true)
    expect(def.complexity.inPlace).toBe(true)
    expect(def.complexity.adaptive).toBe(true)
    expect(def.complexity.recursive).toBe(false)
    expect(def.sourceCode.length).toBe(7)
  })

  it("passes all Section 71 correctness fixtures with identity preservation and untouched caller input", () => {
    const fixtures: readonly (readonly number[])[] = [
      [],
      [0],
      [5],
      [2, 1],
      [1, 2],
      [5, 1, 4, 2, 8],
      [1, 2, 3, 4, 5],
      [5, 4, 3, 2, 1],
      [5, 5, 5, 5],
      [-5, 3, -1, 0, 2],
      [4, 2, 4, 2, 1],
      [2, 3, 4, 5, 6, 7, 8, 1],
    ]

    for (const input of fixtures) {
      const snapshot = [...input]
      const trace = runCocktail(snapshot)
      expect(snapshot).toEqual([...input])
      expect(trace.finalState.items.map((x) => x.value)).toEqual(
        [...input].sort((a, b) => a - b),
      )
      expect(verifyCocktailStability(trace.finalState.items)).toBe(true)
      expect(validateExecutionTrace(trace).valid).toBe(true)
    }
  })

  it("matches exact Section 72–76 metric fixtures across guided, reverse, sorted, early-exit, and smallest-last", () => {
    // Section 72: Guided [5, 1, 4, 2, 8]
    const guided = runCocktail([5, 1, 4, 2, 8])
    const gm = guided.finalState.metrics
    const gs = guided.finalState.cocktailState!
    expect(gm.comparisons).toBe(9)
    expect(gm.swaps).toBe(4)
    expect(gm.writes).toBe(8)
    expect(gs.completedForwardSweeps).toBe(2)
    expect(gs.completedBackwardSweeps).toBe(1)
    expect(gs.completedSweeps).toBe(3)
    expect(gs.directionReversals).toBe(2)
    expect(gs.boundaryMovements).toBe(2)
    expect(gs.terminationReason).toBe("no-swaps-forward")

    // Section 73: Reverse [5, 4, 3, 2, 1]
    const rev = runCocktail([5, 4, 3, 2, 1])
    expect(rev.finalState.metrics.comparisons).toBe(10)
    expect(rev.finalState.metrics.swaps).toBe(10)
    expect(rev.finalState.metrics.writes).toBe(20)
    expect(rev.finalState.cocktailState?.completedForwardSweeps).toBe(2)
    expect(rev.finalState.cocktailState?.completedBackwardSweeps).toBe(2)
    expect(rev.finalState.cocktailState?.completedSweeps).toBe(4)
    expect(rev.finalState.cocktailState?.directionReversals).toBe(3)
    expect(rev.finalState.cocktailState?.boundaryMovements).toBe(4)
    expect(rev.finalState.cocktailState?.terminationReason).toBe("boundaries-converged")

    // Section 74: Sorted [1, 2, 3, 4, 5]
    const sorted = runCocktail([1, 2, 3, 4, 5])
    expect(sorted.finalState.metrics.comparisons).toBe(4)
    expect(sorted.finalState.metrics.swaps).toBe(0)
    expect(sorted.finalState.metrics.writes).toBe(0)
    expect(sorted.finalState.cocktailState?.completedForwardSweeps).toBe(1)
    expect(sorted.finalState.cocktailState?.completedBackwardSweeps).toBe(0)
    expect(sorted.finalState.cocktailState?.directionReversals).toBe(0)
    expect(sorted.finalState.cocktailState?.boundaryMovements).toBe(0)
    expect(sorted.finalState.cocktailState?.terminationReason).toBe("no-swaps-forward")

    // Section 75: Backward early-exit [2, 1, 3, 4]
    const bwdExit = runCocktail([2, 1, 3, 4])
    expect(bwdExit.finalState.metrics.comparisons).toBe(5)
    expect(bwdExit.finalState.metrics.swaps).toBe(1)
    expect(bwdExit.finalState.metrics.writes).toBe(2)
    expect(bwdExit.finalState.cocktailState?.completedForwardSweeps).toBe(1)
    expect(bwdExit.finalState.cocktailState?.completedBackwardSweeps).toBe(1)
    expect(bwdExit.finalState.cocktailState?.directionReversals).toBe(1)
    expect(bwdExit.finalState.cocktailState?.boundaryMovements).toBe(1)
    expect(bwdExit.finalState.cocktailState?.terminationReason).toBe("no-swaps-backward")

    // Section 76: Smallest-last [2, 3, 4, 5, 6, 7, 8, 1] vs Optimized Bubble Sort
    const turtleInput = [2, 3, 4, 5, 6, 7, 8, 1]
    const turtleCocktail = runCocktail(turtleInput)
    expect(turtleCocktail.finalState.metrics.comparisons).toBe(18)
    expect(turtleCocktail.finalState.metrics.swaps).toBe(7)
    expect(turtleCocktail.finalState.metrics.writes).toBe(14)
    expect(turtleCocktail.finalState.cocktailState?.completedSweeps).toBe(3)
    expect(turtleCocktail.finalState.cocktailState?.movementByItemId["el-7"]?.backwardMoves).toBe(7)

    const bubbleOut = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: turtleInput },
      { variant: "optimized" },
    )
    expect(bubbleOut.ok).toBe(true)
    if (bubbleOut.ok) {
      expect(bubbleOut.trace.finalState.metrics.comparisons).toBe(28)
      expect(bubbleOut.trace.finalState.metrics.swaps).toBe(7)
    }
  })

  it("preserves exact duplicate stability on [4, 2, 4, 2] and [3, 1, 3, 2]", () => {
    const dup4 = runCocktail([4, 2, 4, 2])
    expect(dup4.finalState.items.map((i) => `${i.value}@${i.initialIndex}`)).toEqual([
      "2@1",
      "2@3",
      "4@0",
      "4@2",
    ])

    const dupChallenge = runCocktail([3, 1, 3, 2])
    expect(
      dupChallenge.finalState.items.map((i) => `${i.value}@${i.initialIndex}`),
    ).toEqual(["1@1", "2@3", "3@0", "3@2"])
  })

  it("enforces boundaries, per-sweep aggregation, inversion counts, and reversible checkpoint playback", () => {
    const rng = createSeededRng(20111)
    for (let trial = 0; trial < 15; trial++) {
      const len = 2 + Math.floor(rng() * 18)
      const arr = Array.from({ length: len }, () => Math.floor(rng() * 100) - 50)
      const trace = runCocktail(arr)
      const final = trace.finalState
      const cState = final.cocktailState!
      const theory = computeTheoreticalCocktailMetrics(len)

      expect(final.items.map((x) => x.value)).toEqual([...arr].sort((a, b) => a - b))
      expect(verifyCocktailStability(final.items)).toBe(true)
      expect(final.metrics.swaps).toBe(countInversions(arr))
      expect(final.metrics.writes).toBe(final.metrics.swaps * 2)
      expect(final.metrics.comparisons).toBeLessThanOrEqual(theory.worstComparisons)

      const sweepCmpSum = cState.sweepHistory.reduce((s, r) => s + r.comparisons, 0)
      const sweepSwapSum = cState.sweepHistory.reduce((s, r) => s + r.swaps, 0)
      expect(sweepCmpSum).toBe(final.metrics.comparisons)
      expect(sweepSwapSum).toBe(final.metrics.swaps)

      const pureSorted = cocktailShakerSort(
        arr.map((v, idx) => ({ id: `el-${idx}`, value: v, originalIndex: idx })),
      )
      expect(pureSorted.map((x) => x.value)).toEqual([...arr].sort((a, b) => a - b))
    }

    // Reverse checkpoint playback verification on [5, 1, 4, 2, 8]
    const trace = runCocktail([5, 1, 4, 2, 8])
    const controller = new PlaybackController()
    controller.loadTrace(trace)
    controller.jumpToEnd()
    expect(controller.getSnapshot().state?.items.map((i) => i.value)).toEqual([
      1, 2, 4, 5, 8,
    ])
    const midStep = Math.floor(trace.events.length / 2)
    controller.seek(midStep)
    const directMid = reconstructStateAtStep(trace, applyUniversalEvent, midStep).state
    expect(controller.getSnapshot().state?.cocktailState).toEqual(directMid.cocktailState)

    // Schema validation rejects unsafe floats/NaN/out-of-bounds
    expect(cocktailSortInputSchema.safeParse({ values: [1.5] }).success).toBe(false)
    expect(cocktailSortInputSchema.safeParse({ values: [Number.NaN] }).success).toBe(false)
    expect(cocktailSortInputSchema.safeParse({ values: [1_000_000] }).success).toBe(false)
  })
})
