import { describe, expect, it } from "vitest"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { createSeededRng } from "../../../validation/input-validation"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import {
  EXPONENTIAL_SEARCH_CLASSIC_TARGET,
  EXPONENTIAL_SEARCH_CLASSIC_VALUES,
  exponentialSearchAlgorithm,
  exponentialSearchCanonical,
  verifyExponentialSearchInvariants,
  type ExponentialSearchMode,
} from "./index"

function replayAll(
  values: number[],
  target: number,
  mode: ExponentialSearchMode = "any-match",
) {
  const outcome = generateExecutionTrace(
    exponentialSearchAlgorithm,
    { values, target, mode },
    { variant: mode },
  )
  expect(outcome.ok).toBe(true)
  if (!outcome.ok) throw new Error(outcome.message)
  let state = outcome.trace.initialState
  for (const evt of outcome.trace.events) {
    state = applyUniversalEvent(state, evt)
    if (state.exponentialSearchState) {
      for (const chk of verifyExponentialSearchInvariants(
        values,
        state.exponentialSearchState,
      )) {
        expect(chk.ok, `${chk.code}: ${chk.message}`).toBe(true)
      }
    }
  }
  return { trace: outcome.trace, state }
}

describe("exponential-search algorithm engine", () => {
  it("registers exponential-search with canonical routes and 7-language source", () => {
    const registry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
    expect(
      registry.listProductionByCategory("searching").map((a) => a.id),
    ).toContain("exponential-search")
    expect(exponentialSearchAlgorithm.difficulty).toBe("intermediate")
    expect(exponentialSearchAlgorithm.sourceCode).toHaveLength(7)
    expect(exponentialSearchAlgorithm.complexity.bestTime).toBe("Θ(1)")
    expect(exponentialSearchAlgorithm.complexity.worstTime).toBe("Θ(log n)")
  })

  it("matches every canonical Fixture A–J metric count, expansion path, interval & result exactly", () => {
    // Fixture A — Standard [10..100], target 70
    const fixA = replayAll(
      [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      EXPONENTIAL_SEARCH_CLASSIC_TARGET,
      "any-match",
    )
    expect(fixA.state.exponentialSearchState?.result?.index).toBe(6)
    expect(fixA.state.exponentialSearchState?.expansionIndices).toEqual([
      1, 2, 4, 8,
    ])
    expect(fixA.state.exponentialSearchState?.candidateRange).toEqual([5, 8])
    expect(
      fixA.state.exponentialSearchState?.binaryChild?.probedIndices,
    ).toEqual([6])
    expect(fixA.trace.finalMetrics.reads).toBe(6)
    expect(fixA.trace.finalMetrics.comparisons).toBe(7)
    expect(fixA.trace.finalMetrics.boundDoublings).toBe(3)

    // Fixture B — First element match
    const fixB = replayAll([10, 20, 30, 40], 10)
    expect(fixB.state.exponentialSearchState?.result?.index).toBe(0)
    expect(fixB.trace.finalMetrics.initialProbes).toBe(1)
    expect(fixB.trace.finalMetrics.expansionProbes).toBe(0)
    expect(fixB.trace.finalMetrics.binaryProbes).toBe(0)
    expect(fixB.trace.finalMetrics.reads).toBe(1)
    expect(fixB.trace.finalMetrics.comparisons).toBe(1)

    // Fixture C — Out-of-bounds expansion [10..100], target 100
    const fixC = replayAll([...EXPONENTIAL_SEARCH_CLASSIC_VALUES], 100)
    expect(fixC.state.exponentialSearchState?.expansionIndices).toEqual([
      1, 2, 4, 8,
    ])
    expect(fixC.state.exponentialSearchState?.stoppingBound).toBe(16)
    expect(fixC.state.exponentialSearchState?.candidateRange).toEqual([9, 9])
    expect(fixC.state.exponentialSearchState?.result?.index).toBe(9)
    expect(fixC.trace.finalMetrics.reads).toBe(6)
    expect(fixC.trace.finalMetrics.comparisons).toBe(7)
    expect(fixC.trace.finalMetrics.boundDoublings).toBe(4)

    // Fixture D — Duplicates [1,2,4,4,4,4,7,9], target 4, first-occurrence
    const fixD = replayAll([1, 2, 4, 4, 4, 4, 7, 9], 4, "first-occurrence")
    expect(fixD.state.exponentialSearchState?.expansionIndices).toEqual([1, 2])
    expect(fixD.state.exponentialSearchState?.candidateRange).toEqual([2, 2])
    expect(fixD.state.exponentialSearchState?.result?.index).toBe(2)

    // Fixture E — Duplicate expansion match [1,2,3,4,7,7,7,7,7,9], target 7
    const fixE = replayAll(
      [1, 2, 3, 4, 7, 7, 7, 7, 7, 9],
      7,
      "first-occurrence",
    )
    expect(fixE.state.exponentialSearchState?.expansionIndices).toEqual([
      1, 2, 4,
    ])
    expect(fixE.state.exponentialSearchState?.candidateRange).toEqual([3, 4])
    expect(fixE.state.exponentialSearchState?.result?.index).toBe(4)

    // Fixture F — Target below minimum
    const fixF = replayAll([10, 20, 30, 40], 5)
    expect(fixF.state.exponentialSearchState?.result?.index).toBe(-1)
    expect(fixF.trace.finalMetrics.reads).toBe(1)
    expect(fixF.trace.finalMetrics.comparisons).toBe(2)

    // Fixture G — Missing target
    const fixG = replayAll([10, 20, 30, 40, 50], 35)
    expect(fixG.state.exponentialSearchState?.expansionIndices).toEqual([
      1, 2, 4,
    ])
    expect(fixG.state.exponentialSearchState?.candidateRange).toEqual([3, 4])
    expect(
      fixG.state.exponentialSearchState?.binaryChild?.probedIndices,
    ).toEqual([3])
    expect(fixG.state.exponentialSearchState?.result?.index).toBe(-1)
    expect(fixG.trace.finalMetrics.reads).toBe(5)
    expect(fixG.trace.finalMetrics.comparisons).toBe(7)

    // Fixture H — Singleton
    const fixH = replayAll([42], 42)
    expect(fixH.state.exponentialSearchState?.result?.index).toBe(0)
    expect(fixH.trace.finalMetrics.reads).toBe(1)

    // Fixture I — Empty
    const fixI = replayAll([], 42)
    expect(fixI.state.exponentialSearchState?.result?.index).toBe(-1)
    expect(fixI.trace.finalMetrics.reads).toBe(0)
    expect(fixI.trace.finalMetrics.comparisons).toBe(0)

    // Fixture J — Empty candidate interval
    const fixJ = replayAll([10, 20, 30, 40, 50], 100)
    expect(fixJ.state.exponentialSearchState?.expansionIndices).toEqual([
      1, 2, 4,
    ])
    expect(fixJ.state.exponentialSearchState?.stoppingBound).toBe(8)
    expect(fixJ.state.exponentialSearchState?.candidateRange).toEqual([5, 4])
    expect(fixJ.state.exponentialSearchState?.result?.index).toBe(-1)
    expect(fixJ.trace.finalMetrics.binaryProbes).toBe(0)
    expect(fixJ.trace.finalMetrics.reads).toBe(4)
    expect(fixJ.trace.finalMetrics.comparisons).toBe(5)
  })

  it("matches oracle across randomized sorted arrays and supports checkpoint reconstruction", () => {
    const rng = createSeededRng(20205)
    for (let trial = 0; trial < 40; trial++) {
      const len = Math.floor(rng() * 36)
      const values = Array.from(
        { length: len },
        () => Math.floor(rng() * 50) - 20,
      ).sort((a, b) => a - b)
      const candidateTarget =
        len > 0 && rng() > 0.25
          ? values[Math.floor(rng() * len)]!
          : Math.floor(rng() * 60) - 25

      const anyIdx = exponentialSearchCanonical(
        values,
        candidateTarget,
        "any-match",
      )
      const firstOracle = values.indexOf(candidateTarget)
      if (firstOracle === -1) expect(anyIdx).toBe(-1)
      else expect(values[anyIdx]).toBe(candidateTarget)

      const firstIdx = exponentialSearchCanonical(
        values,
        candidateTarget,
        "first-occurrence",
      )
      expect(firstIdx).toBe(firstOracle)

      if (trial < 10) {
        const res = replayAll(values, candidateTarget, "first-occurrence")
        expect(res.state.exponentialSearchState?.result?.index).toBe(
          firstOracle,
        )
      }
    }

    // Checkpoint seek reconstruction sanity check
    const built = generateExecutionTrace(exponentialSearchAlgorithm, {
      values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      target: 70,
      mode: "any-match",
    })
    expect(built.ok).toBe(true)
    if (!built.ok) return
    const midStep = Math.floor(built.trace.events.length / 2)
    const reconstructed = reconstructStateAtStep(
      built.trace,
      applyUniversalEvent,
      midStep,
    )
    expect(reconstructed.clampedStep).toBe(midStep)
  })
})
