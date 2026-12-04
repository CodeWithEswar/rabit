import { describe, expect, it } from "vitest"
import { applyUniversalEvent } from "../../../core/state-reducer"
import { generateExecutionTrace } from "../../../core/trace-builder"
import { createDefaultAlgorithmRegistry } from "../../../fixtures/index"
import { reconstructStateAtStep } from "../../../playback/checkpoints"
import {
  fibonacciSearchAlgorithm,
  fibonacciSearchCanonical,
  verifyFibonacciSearchInvariants,
  type FibonacciSearchMode,
} from "./index"

function runTracedFibonacciSearch(
  values: number[],
  target: number,
  mode: FibonacciSearchMode = "any-match",
) {
  const res = generateExecutionTrace(
    fibonacciSearchAlgorithm,
    { values, target, mode },
    { variant: mode, seed: 1337 },
  )
  expect(res.ok).toBe(true)
  if (!res.ok) {
    throw new Error(res.message)
  }

  let cursor = res.trace.initialState
  const states = [cursor]
  const original = [...values]

  for (const evt of res.trace.events) {
    cursor = applyUniversalEvent(cursor, evt)
    states.push(cursor)
    const report = verifyFibonacciSearchInvariants(cursor, original)
    expect(report.violations).toEqual([])
  }

  return {
    trace: res.trace,
    states,
    finalState: cursor,
  }
}

describe("Phase 20.2.06 — Fibonacci Search Engine", () => {
  it("registers fibonacci-search in production searching catalog with canonical metadata", () => {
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
    const def = registry.getProduction("fibonacci-search")
    expect(def?.complexity.worstTime).toBe("Θ(log n)")
    expect(def?.complexity.auxiliarySpace).toBe("Θ(1)")
    expect(def?.sourceCode).toHaveLength(7)
    expect(def?.rendererId).toBe("fibonacci-search-pipeline")
  })

  it("matches deterministic Fixtures A through J with exact probes and metric accounting", () => {
    // Fixture A — Standard [10..100], target 70 -> probes [4, 7, 5, 6], index 6
    const fixA = runTracedFibonacciSearch(
      [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
      70,
      "any-match",
    )
    expect(fixA.finalState.fibonacciSearchState?.result?.index).toBe(6)
    expect(fixA.finalState.fibonacciSearchState?.inspectedIndices).toEqual([
      4, 7, 5, 6,
    ])
    expect(fixA.trace.finalMetrics.reads).toBe(4)
    expect(fixA.trace.finalMetrics.mainLoopProbes).toBe(4)
    expect(fixA.trace.finalMetrics.finalCandidateProbes).toBe(0)
    expect(fixA.trace.finalMetrics.comparisons).toBe(6)
    expect(fixA.trace.finalMetrics.fibonacciAdditions).toBe(5)
    expect(fixA.trace.finalMetrics.windowReductions).toBe(3)
    expect(fixA.trace.finalMetrics.offsetUpdates).toBe(2)

    // Fixture B — Target at initial probe [10..100], target 50 -> 1 read, 2 comparisons
    const fixB = runTracedFibonacciSearch(
      [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
      50,
      "any-match",
    )
    expect(fixB.finalState.fibonacciSearchState?.result?.index).toBe(4)
    expect(fixB.trace.finalMetrics.reads).toBe(1)
    expect(fixB.trace.finalMetrics.comparisons).toBe(2)

    // Fixture C — Final candidate check [10, 20], target 20 -> main probe 0, final candidate 1
    const fixC = runTracedFibonacciSearch([10, 20], 20, "any-match")
    expect(fixC.finalState.fibonacciSearchState?.result?.index).toBe(1)
    expect(fixC.finalState.fibonacciSearchState?.finalCandidateIndex).toBe(1)
    expect(fixC.trace.finalMetrics.mainLoopProbes).toBe(1)
    expect(fixC.trace.finalMetrics.finalCandidateProbes).toBe(1)
    expect(fixC.trace.finalMetrics.reads).toBe(2)
    expect(fixC.trace.finalMetrics.comparisons).toBe(2)

    // Fixture D — First occurrence [1,2,4,4,4,4,7,9], target 4 -> 2
    const fixD = runTracedFibonacciSearch(
      [1, 2, 4, 4, 4, 4, 7, 9],
      4,
      "first-occurrence",
    )
    expect(fixD.finalState.fibonacciSearchState?.result?.index).toBe(2)

    // Fixture E — All equal [7,7,7,7,7,7], target 7 -> 0
    const fixE = runTracedFibonacciSearch(
      [7, 7, 7, 7, 7, 7],
      7,
      "first-occurrence",
    )
    expect(fixE.finalState.fibonacciSearchState?.result?.index).toBe(0)

    // Fixture F — Missing target [10,20,30,40,50], target 35 -> -1
    const fixF = runTracedFibonacciSearch([10, 20, 30, 40, 50], 35, "any-match")
    expect(fixF.finalState.fibonacciSearchState?.result?.index).toBe(-1)

    // Fixture G — Negative values [-30,-20,-10,0,10,20], target -10 -> 2
    const fixG = runTracedFibonacciSearch(
      [-30, -20, -10, 0, 10, 20],
      -10,
      "any-match",
    )
    expect(fixG.finalState.fibonacciSearchState?.result?.index).toBe(2)

    // Fixture H — Singleton [42], target 42 -> 0, 0 loop additions, 1 final read
    const fixH = runTracedFibonacciSearch([42], 42, "any-match")
    expect(fixH.finalState.fibonacciSearchState?.result?.index).toBe(0)
    expect(fixH.trace.finalMetrics.fibonacciAdditions).toBe(0)
    expect(fixH.trace.finalMetrics.mainLoopProbes).toBe(0)
    expect(fixH.trace.finalMetrics.finalCandidateProbes).toBe(1)
    expect(fixH.trace.finalMetrics.reads).toBe(1)

    // Fixture I — Empty [], target 42 -> -1, 0 reads
    const fixI = runTracedFibonacciSearch([], 42, "any-match")
    expect(fixI.finalState.fibonacciSearchState?.result?.index).toBe(-1)
    expect(fixI.trace.finalMetrics.reads).toBe(0)
    expect(fixI.trace.finalMetrics.comparisons).toBe(0)
    expect(fixI.trace.finalMetrics.fibonacciAdditions).toBe(0)

    // Fixture J — Clamped probe [10,20,30,40,50,60], target 100 -> -1 with clamping event
    const fixJ = runTracedFibonacciSearch(
      [10, 20, 30, 40, 50, 60],
      100,
      "any-match",
    )
    expect(fixJ.finalState.fibonacciSearchState?.result?.index).toBe(-1)
    expect(fixJ.trace.finalMetrics.probeClamps).toBeGreaterThanOrEqual(1)
  })

  it("verifies randomized property tests, exhaustive small duplicates, input validation, and exact checkpoint reconstruction", () => {
    // Reject unsorted inputs cleanly
    const unsorted = generateExecutionTrace(fibonacciSearchAlgorithm, {
      values: [20, 5, 30],
      target: 5,
      mode: "any-match",
    })
    expect(unsorted.ok).toBe(false)

    // Exhaustive small duplicate arrays up to length 5 comparing against indexOf
    const smallArrays = [
      [],
      [5],
      [5, 5],
      [2, 5],
      [2, 5, 5],
      [5, 5, 9],
      [1, 3, 3, 3, 7],
      [-5, -5, -1, 0, 0],
    ]
    for (const arr of smallArrays) {
      const targets = new Set([...arr, -10, 0, 4, 6, 12])
      for (const target of targets) {
        const expectedFirst = arr.indexOf(target)
        const firstIdx = fibonacciSearchCanonical(
          arr,
          target,
          "first-occurrence",
        )
        expect(firstIdx).toBe(expectedFirst)

        const anyIdx = fibonacciSearchCanonical(arr, target, "any-match")
        if (expectedFirst === -1) {
          expect(anyIdx).toBe(-1)
        } else {
          expect(anyIdx).toBeGreaterThanOrEqual(0)
          expect(arr[anyIdx]).toBe(target)
        }
      }
    }

    // Seeded 40-trial randomized sorted oracle (traced vs canonical vs indexOf)
    let seed = 424242
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }

    for (let trial = 0; trial < 40; trial++) {
      const len = Math.floor(nextRand() * 25)
      const values = Array.from(
        { length: len },
        () => Math.floor(nextRand() * 30) - 10,
      ).sort((a, b) => a - b)
      const pickExisting = len > 0 && trial % 3 !== 0
      const target = pickExisting
        ? values[Math.floor(nextRand() * len)]!
        : Math.floor(nextRand() * 35) - 12

      for (const mode of ["any-match", "first-occurrence"] as const) {
        const canonical = fibonacciSearchCanonical(values, target, mode)
        const traced = runTracedFibonacciSearch(values, target, mode)
        const tracedResult =
          traced.finalState.fibonacciSearchState?.result?.index
        expect(tracedResult).toBe(canonical)

        if (mode === "first-occurrence") {
          expect(canonical).toBe(values.indexOf(target))
        } else if (values.includes(target)) {
          expect(canonical).toBeGreaterThanOrEqual(0)
          expect(values[canonical]).toBe(target)
        } else {
          expect(canonical).toBe(-1)
        }
      }
    }

    // Exact backward/checkpoint state reconstruction
    const { trace, states } = runTracedFibonacciSearch(
      [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
      70,
      "any-match",
    )
    for (let step = trace.events.length - 1; step >= 0; step--) {
      const reconstructed = reconstructStateAtStep(
        trace,
        applyUniversalEvent,
        step,
      )
      expect(reconstructed.state.fibonacciSearchState).toEqual(
        states[step + 1]?.fibonacciSearchState,
      )
    }
  })
})
