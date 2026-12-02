import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { createSeededRng } from "../../../validation/input-validation"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import {
  computeDistributionStatistics,
  computeInterpolationEstimate,
  EQUAL_BOUNDARIES_EXPLANATION,
  generateInterpolationDistribution,
  INTERPOLATION_SEARCH_CLASSIC_TARGET,
  INTERPOLATION_SEARCH_CLASSIC_VALUES,
  interpolationSearchAlgorithm,
  interpolationSearchCanonical,
  verifyInterpolationSearchInvariants,
} from "./index"

function replayFinalState(
  values: number[],
  target: number,
  mode: "any-match" | "first-occurrence" = "any-match",
) {
  const outcome = generateExecutionTrace(
    interpolationSearchAlgorithm,
    { values, target, mode },
    { variant: mode },
  )
  expect(outcome.ok).toBe(true)
  if (!outcome.ok) {
    throw new Error(outcome.message)
  }
  let state = outcome.trace.initialState
  for (const evt of outcome.trace.events) {
    state = applyUniversalEvent(state, evt)
    if (state.interpolationSearchState) {
      const checks = verifyInterpolationSearchInvariants(
        values,
        state.interpolationSearchState,
      )
      for (const chk of checks) {
        expect(chk.ok, `${chk.code}: ${chk.message}`).toBe(true)
      }
    }
  }
  return { outcome: outcome.trace, state }
}

describe("interpolation-search algorithm engine", () => {
  it("registers interpolation-search with canonical metadata, complexity, and 7-language source", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toContain("interpolation-search")
    expect(interpolationSearchAlgorithm.difficulty).toBe("intermediate")
    expect(interpolationSearchAlgorithm.sourceCode).toHaveLength(7)
    expect(interpolationSearchAlgorithm.complexity.bestTime).toBe("Θ(1)")
    expect(interpolationSearchAlgorithm.complexity.worstTime).toBe("Θ(n)")
  })

  it("matches every canonical Fixture A–J metric count & result exactly", () => {
    // Fixture A — Uniform arithmetic progression
    const fixA = replayFinalState(
      [...INTERPOLATION_SEARCH_CLASSIC_VALUES],
      INTERPOLATION_SEARCH_CLASSIC_TARGET,
      "any-match",
    )
    expect(fixA.state.interpolationSearchState?.result?.index).toBe(6)
    expect(fixA.outcome.finalMetrics.iterations).toBe(1)
    expect(fixA.outcome.finalMetrics.probes).toBe(1)
    expect(fixA.outcome.finalMetrics.reads).toBe(3)
    expect(fixA.outcome.finalMetrics.comparisons).toBe(4)

    // Fixture B — Skewed [1..9, 1000], target 9
    const fixB = replayFinalState(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000],
      9,
      "any-match",
    )
    expect(fixB.state.interpolationSearchState?.result?.index).toBe(8)
    expect(fixB.outcome.finalMetrics.iterations).toBe(9)
    expect(fixB.outcome.finalMetrics.probes).toBe(9)
    expect(fixB.outcome.finalMetrics.reads).toBe(27)
    expect(fixB.outcome.finalMetrics.comparisons).toBe(44)
    expect(fixB.outcome.finalMetrics.boundaryUpdates).toBe(8)

    // Fixture C — Equal boundaries present
    const fixC = replayFinalState([7, 7, 7, 7], 7)
    expect(fixC.state.interpolationSearchState?.result?.index).toBe(0)
    expect(fixC.outcome.finalMetrics.iterations).toBe(1)
    expect(fixC.outcome.finalMetrics.probes).toBe(0)
    expect(fixC.outcome.finalMetrics.boundaryReads).toBe(2)
    expect(fixC.outcome.finalMetrics.comparisons).toBe(3)
    expect(fixC.outcome.finalMetrics.divisionOperations).toBe(0)
    expect(
      fixC.state.interpolationSearchState?.formula?.equalBoundaryExplanation,
    ).toBe(EQUAL_BOUNDARIES_EXPLANATION)

    // Fixture D — Equal boundaries absent
    const fixD = replayFinalState([7, 7, 7, 7], 8)
    expect(fixD.state.interpolationSearchState?.result?.index).toBe(-1)
    expect(fixD.outcome.finalMetrics.iterations).toBe(1)
    expect(fixD.outcome.finalMetrics.probes).toBe(0)
    expect(fixD.outcome.finalMetrics.boundaryReads).toBe(2)
    expect(fixD.outcome.finalMetrics.comparisons).toBe(2)
    expect(fixD.outcome.finalMetrics.divisionOperations).toBe(0)

    // Fixture E — Target below minimum
    const fixE = replayFinalState([10, 20, 30, 40], 5)
    expect(fixE.state.interpolationSearchState?.result?.index).toBe(-1)
    expect(fixE.outcome.finalMetrics.iterations).toBe(1)
    expect(fixE.outcome.finalMetrics.probes).toBe(0)
    expect(fixE.outcome.finalMetrics.boundaryReads).toBe(2)
    expect(fixE.outcome.finalMetrics.comparisons).toBe(1)

    // Fixture F — Duplicates (first-occurrence)
    const fixF = replayFinalState(
      [1, 2, 4, 4, 4, 4, 7, 9],
      4,
      "first-occurrence",
    )
    expect(fixF.state.interpolationSearchState?.result?.index).toBe(2)

    // Fixture G — Negative values
    const fixG = replayFinalState([-30, -20, -10, 0, 10, 20, 30], -10)
    expect(fixG.state.interpolationSearchState?.result?.index).toBe(2)
    expect(fixG.outcome.finalMetrics.probes).toBe(1)

    // Fixture H — Missing target between elements
    const fixH = replayFinalState([10, 20, 30, 40, 50], 35)
    expect(fixH.state.interpolationSearchState?.result?.index).toBe(-1)
    expect(fixH.outcome.finalMetrics.iterations).toBe(2)
    expect(fixH.outcome.finalMetrics.probes).toBe(1)
    expect(fixH.outcome.finalMetrics.reads).toBe(5)
    expect(fixH.outcome.finalMetrics.comparisons).toBe(6)

    // Fixture I — Singleton
    const fixI = replayFinalState([42], 42)
    expect(fixI.state.interpolationSearchState?.result?.index).toBe(0)
    expect(fixI.outcome.finalMetrics.probes).toBe(0)
    expect(fixI.outcome.finalMetrics.divisionOperations).toBe(0)

    // Fixture J — Empty
    const fixJ = replayFinalState([], 42)
    expect(fixJ.state.interpolationSearchState?.result?.index).toBe(-1)
    expect(fixJ.outcome.finalMetrics.iterations).toBe(0)
    expect(fixJ.outcome.finalMetrics.probes).toBe(0)
    expect(fixJ.outcome.finalMetrics.reads).toBe(0)
    expect(fixJ.outcome.finalMetrics.comparisons).toBe(0)

    // Fixture K — Unsorted rejection
    const fixK = generateExecutionTrace(interpolationSearchAlgorithm, {
      values: [20, 5, 30],
      target: 5,
      mode: "any-match",
    })
    expect(fixK.ok).toBe(false)
    if (!fixK.ok) {
      expect(fixK.message).toMatch(/non-decreasing order/i)
    }
  })

  it("guards against division by zero and overflow in estimate computation", () => {
    const zero = computeInterpolationEstimate({
      low: 0,
      high: 3,
      lowValue: 7,
      highValue: 7,
      target: 7,
    })
    expect(zero.ok).toBe(false)
    if (!zero.ok) expect(zero.code).toBe("zero-denominator")

    // Large difference staying exact via BigInt without precision drift
    const large = computeInterpolationEstimate({
      low: 0,
      high: 127,
      lowValue: -999_999,
      highValue: 999_999,
      target: 0,
    })
    expect(large.ok).toBe(true)
    if (large.ok) {
      expect(large.position).toBeGreaterThanOrEqual(0)
      expect(large.position).toBeLessThanOrEqual(127)
    }
  })

  it("generates bounded deterministic distributions and accurate statistics", () => {
    for (const kind of [
      "uniform-arithmetic",
      "seeded-uniform",
      "quadratic-growth",
      "exponential-growth",
      "clustered-values",
      "large-gaps",
      "duplicate-heavy",
      "all-equal",
      "negative-values",
      "skewed-tail",
    ] as const) {
      const arr = generateInterpolationDistribution(kind, { size: 12 })
      expect(arr.length).toBeGreaterThan(0)
      for (let i = 1; i < arr.length; i++) {
        expect(arr[i]!).toBeGreaterThanOrEqual(arr[i - 1]!)
      }
      const stats = computeDistributionStatistics(arr)
      expect(stats.length).toBe(arr.length)
      expect(stats.min).toBe(arr[0])
      expect(stats.max).toBe(arr[arr.length - 1])
    }

    expect(computeDistributionStatistics([]).meanGap).toBeNull()
    expect(computeDistributionStatistics([42]).meanGap).toBeNull()
  })

  it("matches oracle across randomized sorted arrays for both any-match and first-occurrence", () => {
    const rng = createSeededRng(20204)
    for (let trial = 0; trial < 40; trial++) {
      const len = Math.floor(rng() * 32)
      const values = Array.from(
        { length: len },
        () => Math.floor(rng() * 50) - 20,
      ).sort((a, b) => a - b)
      const candidateTarget =
        len > 0 && rng() > 0.25
          ? values[Math.floor(rng() * len)]!
          : Math.floor(rng() * 60) - 25

      const anyIdx = interpolationSearchCanonical(
        values,
        candidateTarget,
        "any-match",
      )
      const firstOracle = values.indexOf(candidateTarget)
      if (firstOracle === -1) {
        expect(anyIdx).toBe(-1)
      } else {
        expect(values[anyIdx]).toBe(candidateTarget)
      }

      const firstIdx = interpolationSearchCanonical(
        values,
        candidateTarget,
        "first-occurrence",
      )
      expect(firstIdx).toBe(firstOracle)

      if (trial < 10) {
        const traced = replayFinalState(
          values,
          candidateTarget,
          "first-occurrence",
        )
        expect(traced.state.interpolationSearchState?.result?.index).toBe(
          firstOracle,
        )
      }
    }
  })

  it("supports deterministic trace generation and checkpoint replay", () => {
    const res1 = generateExecutionTrace(interpolationSearchAlgorithm, {
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000],
      target: 9,
      mode: "any-match",
    })
    const res2 = generateExecutionTrace(interpolationSearchAlgorithm, {
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000],
      target: 9,
      mode: "any-match",
    })
    expect(res1.ok).toBe(true)
    expect(res2.ok).toBe(true)
    if (!res1.ok || !res2.ok) return
    expect(res1.trace.events.length).toBe(res2.trace.events.length)
    expect(res1.trace.finalMetrics).toEqual(res2.trace.finalMetrics)
  })
})
