import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { createSeededRng } from "../../../validation/input-validation"
import {
  assertTernarySearchInvariants,
  calculateTernaryMidpoints,
  computeHypotheticalTernaryPartition,
  computeTernaryPartitions,
  ternarySearchAlgorithm,
  ternarySearchCanonical,
  type TernarySearchMode,
} from "./index"

function executeCollected(
  values: number[],
  target: number,
  mode: TernarySearchMode = "any-match",
) {
  const res = generateExecutionTrace(
    ternarySearchAlgorithm,
    { values, target, mode },
    { variant: mode },
  )
  expect(res.ok).toBe(true)
  if (!res.ok) throw new Error(res.message)

  const states = [res.trace.initialState]
  let cursor = res.trace.initialState
  let previousSpan = values.length
  for (const evt of res.trace.events) {
    cursor = applyUniversalEvent(cursor, evt)
    states.push(cursor)

    const ts = cursor.ternarySearchState
    if (
      ts &&
      evt.type === "ternary.midpoints_calculated" &&
      ts.mid1 !== null &&
      ts.mid2 !== null
    ) {
      assertTernarySearchInvariants({
        originalValues: values,
        currentValues: cursor.items.map((item) => item.value),
        target,
        mode,
        low: ts.low,
        high: ts.high,
        mid1: ts.mid1,
        mid2: ts.mid2,
        previousSpan: evt.payload.iteration === 1 ? undefined : previousSpan,
        accessedIndices: ts.inspectedIndices,
        eliminatedIndices: ts.eliminatedIndices,
        provisionalMatchIndex: ts.provisionalMatchIndex,
      })
      previousSpan = ts.high - ts.low + 1
    }
  }

  return {
    trace: res.trace,
    states,
    finalState: states[states.length - 1]!,
  }
}

describe("Phase 20.2.07 — Ternary Search Engine", () => {
  it("registers ternary-search cleanly, checks all deterministic Fixtures A–L, and enforces single-read on coinciding midpoints", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toEqual([
      "linear-search",
      "binary-search",
      "jump-search",
      "interpolation-search",
      "exponential-search",
      "fibonacci-search",
      "ternary-search",
      "hash-based-search",
    ])

    const classic = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

    // Fixture A: Right partition -> 7 (2 iterations, 3 reads, 5 comparisons)
    const fixA = executeCollected(classic, 80, "any-match")
    expect(fixA.finalState.ternarySearchState?.result?.index).toBe(7)
    expect(fixA.trace.finalMetrics.iterations).toBe(2)
    expect(fixA.trace.finalMetrics.reads).toBe(3)
    expect(fixA.trace.finalMetrics.equalityComparisons).toBe(3)
    expect(fixA.trace.finalMetrics.orderingComparisons).toBe(2)
    expect(fixA.trace.finalMetrics.comparisons).toBe(5)
    expect(fixA.trace.finalMetrics.rightPartitions).toBe(1)

    // Fixture B: First midpoint match -> 3 (1 iteration, 1 read, 1 comparison)
    const fixB = executeCollected(classic, 40, "any-match")
    expect(fixB.finalState.ternarySearchState?.result?.index).toBe(3)
    expect(fixB.trace.finalMetrics.iterations).toBe(1)
    expect(fixB.trace.finalMetrics.reads).toBe(1)
    expect(fixB.trace.finalMetrics.comparisons).toBe(1)

    // Fixture C: Second midpoint match -> 6 (1 iteration, 2 reads, 2 comparisons)
    const fixC = executeCollected(classic, 70, "any-match")
    expect(fixC.finalState.ternarySearchState?.result?.index).toBe(6)
    expect(fixC.trace.finalMetrics.iterations).toBe(1)
    expect(fixC.trace.finalMetrics.reads).toBe(2)
    expect(fixC.trace.finalMetrics.comparisons).toBe(2)

    // Fixture D: Middle partition -> 4 (2 iterations, 3 reads, 5 comparisons)
    const fixD = executeCollected(classic, 50, "any-match")
    expect(fixD.finalState.ternarySearchState?.result?.index).toBe(4)
    expect(fixD.trace.finalMetrics.iterations).toBe(2)
    expect(fixD.trace.finalMetrics.reads).toBe(3)
    expect(fixD.trace.finalMetrics.comparisons).toBe(5)

    // Fixture E: Left partition -> 0 (2 iterations, 3 reads, 4 comparisons)
    const fixE = executeCollected(classic, 10, "any-match")
    expect(fixE.finalState.ternarySearchState?.result?.index).toBe(0)
    expect(fixE.trace.finalMetrics.iterations).toBe(2)
    expect(fixE.trace.finalMetrics.reads).toBe(3)
    expect(fixE.trace.finalMetrics.comparisons).toBe(4)

    // Fixture F: First-occurrence duplicates -> 2
    const fixF = executeCollected(
      [1, 2, 4, 4, 4, 4, 7, 9],
      4,
      "first-occurrence",
    )
    expect(fixF.finalState.ternarySearchState?.result?.index).toBe(2)

    // Second-midpoint duplicate continuation must retain left AND middle ([0, mid2 - 1])
    const dupMiddle = executeCollected(
      [1, 2, 2, 3, 5, 5, 5, 9],
      5,
      "first-occurrence",
    )
    expect(dupMiddle.finalState.ternarySearchState?.result?.index).toBe(4)

    // Fixture G: All equal -> 0
    const fixG = executeCollected([7, 7, 7, 7, 7, 7], 7, "first-occurrence")
    expect(fixG.finalState.ternarySearchState?.result?.index).toBe(0)

    // Fixture H & I: Singleton match & coinciding single-read miss
    const fixH = executeCollected([42], 42, "any-match")
    expect(fixH.finalState.ternarySearchState?.result?.index).toBe(0)
    expect(fixH.trace.finalMetrics.reads).toBe(1)
    expect(fixH.trace.finalMetrics.comparisons).toBe(1)

    const fixI = executeCollected([42], 50, "any-match")
    expect(fixI.finalState.ternarySearchState?.result?.index).toBe(-1)
    expect(fixI.trace.finalMetrics.reads).toBe(1)
    expect(fixI.trace.finalMetrics.comparisons).toBe(1)
    expect(fixI.trace.finalMetrics.coincidingMidpointStops).toBe(1)

    // Fixture J, K, L
    const fixJ = executeCollected([], 42, "any-match")
    expect(fixJ.finalState.ternarySearchState?.result?.index).toBe(-1)
    expect(fixJ.trace.finalMetrics.iterations).toBe(0)
    expect(fixJ.trace.finalMetrics.reads).toBe(0)
    expect(fixJ.trace.finalMetrics.comparisons).toBe(0)

    const fixK = executeCollected([10, 20, 30, 40, 50], 35, "any-match")
    expect(fixK.finalState.ternarySearchState?.result?.index).toBe(-1)

    const fixL = executeCollected([-30, -20, -10, 0, 10, 20], -10, "any-match")
    expect(fixL.finalState.ternarySearchState?.result?.index).toBe(2)
  })

  it("verifies midpoint/partition mathematics, duplicate-free exhaustive small arrays, randomized oracle parity, and checkpoints", () => {
    const mid = calculateTernaryMidpoints(0, 9)
    expect(mid).toEqual({
      low: 0,
      high: 9,
      remaining: 10,
      third: 3,
      mid1: 3,
      mid2: 6,
      midpointsCoincide: false,
    })

    const parts = computeTernaryPartitions(0, 3, 6, 9)
    expect(parts).toEqual({
      left: [0, 2],
      middle: [4, 5],
      right: [7, 9],
      leftCount: 3,
      middleCount: 2,
      rightCount: 3,
    })

    const hyp = computeHypotheticalTernaryPartition(15, 0, 14, "middle")
    expect(hyp.third).toBe(4)
    expect(hyp.mid1).toBe(4)
    expect(hyp.mid2).toBe(10)
    expect(hyp.remainingCandidates).toBe(5)
    expect(hyp.eliminatedCount).toBe(10)

    // Unsorted rejection
    const badRes = generateExecutionTrace(ternarySearchAlgorithm, {
      values: [20, 5, 30],
      target: 5,
      mode: "any-match",
    })
    expect(badRes.ok).toBe(false)

    // Exhaustive small duplicate patterns (n <= 4)
    for (let n = 0; n <= 4; n += 1) {
      const choices =
        n === 0
          ? [[]]
          : [[1], [1, 2], [2, 2], [1, 2, 2], [1, 2, 2, 4], [5, 5, 5, 5]]
      for (const arr of choices) {
        for (const t of [0, 1, 2, 3, 4, 5, 6]) {
          expect(ternarySearchCanonical(arr, t, "first-occurrence")).toBe(
            arr.indexOf(t),
          )
          const anyIdx = ternarySearchCanonical(arr, t, "any-match")
          if (arr.indexOf(t) === -1) expect(anyIdx).toBe(-1)
          else expect(arr[anyIdx]).toBe(t)
        }
      }
    }

    // 40 seeded random sorted arrays with duplicates and negatives
    const nextRand = createSeededRng(20207)
    const nextInt = (min: number, max: number) =>
      min + Math.floor(nextRand() * (max - min + 1))

    for (let trial = 0; trial < 40; trial += 1) {
      const len = 1 + nextInt(0, 30)
      const arr = Array.from({ length: len }, () => nextInt(-25, 25)).sort(
        (a, b) => a - b,
      )
      const target =
        trial % 3 === 0 ? arr[nextInt(0, len - 1)]! : nextInt(-30, 30)

      const firstExec = executeCollected(arr, target, "first-occurrence")
      expect(firstExec.finalState.ternarySearchState?.result?.index).toBe(
        arr.indexOf(target),
      )

      const anyIdx = ternarySearchCanonical(arr, target, "any-match")
      if (arr.indexOf(target) === -1) expect(anyIdx).toBe(-1)
      else expect(arr[anyIdx]).toBe(target)
    }

    // Checkpoint reconstruction parity
    const traced = executeCollected(
      [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
      80,
      "any-match",
    )
    for (let s = 0; s < traced.trace.events.length; s += 1) {
      const reconstructed = reconstructStateAtStep(
        traced.trace,
        applyUniversalEvent,
        s,
      )
      expect(reconstructed.state.ternarySearchState).toEqual(
        traced.states[s + 1]?.ternarySearchState,
      )
      expect(reconstructed.state.metrics).toEqual(traced.states[s + 1]?.metrics)
    }
  })
})
