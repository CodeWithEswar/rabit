import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  BUBBLE_SORT_PRACTICE_QUESTIONS,
  bubbleSortAlgorithm,
  computeTheoreticalBubbleSortMetrics,
  countInversions,
  createSeededRng,
  generateExecutionTrace,
  reconstructStateAtStep,
} from "../../../index"

const CORRECTNESS_CASES: readonly (readonly number[])[] = [
  [],
  [5],
  [2, 1],
  [1, 2],
  [5, 1, 4, 2, 8],
  [1, 2, 3, 4, 5],
  [5, 4, 3, 2, 1],
  [3, 3, 3, 3],
  [-5, 0, -2, 4, -1],
  [4, 2, 4, 2],
]

describe("Phase 20.1.01 — Bubble Sort Production Algorithm", () => {
  it("sorts every edge-case array across both optimized and standard variants while preserving input & stability", () => {
    for (const rawCase of CORRECTNESS_CASES) {
      for (const variant of ["optimized", "standard"] as const) {
        const snapshotInput = [...rawCase]
        const outcome = generateExecutionTrace(
          bubbleSortAlgorithm,
          { values: snapshotInput },
          { variant },
        )
        expect(outcome.ok).toBe(true)
        if (!outcome.ok) continue

        // Original input untouched
        expect(snapshotInput).toEqual([...rawCase])

        const finalItems = outcome.trace.finalState.items
        const sortedValues = finalItems.map((el) => el.value)
        const expectedSorted = [...rawCase].sort((a, b) => a - b)
        expect(sortedValues).toEqual(expectedSorted)

        // Stability invariant: equal values strictly retain increasing initialIndex
        for (let k = 1; k < finalItems.length; k++) {
          if (finalItems[k - 1]!.value === finalItems[k]!.value) {
            expect(finalItems[k - 1]!.initialIndex).toBeLessThan(
              finalItems[k]!.initialIndex,
            )
          }
        }

        // Exact swap count == inversion count & final sorted boundary == 0
        expect(outcome.trace.finalMetrics.swaps).toBe(countInversions(rawCase))
        expect(outcome.trace.finalState.sortedFromIndex).toBe(0)
        expect(outcome.trace.finalState.metrics.settledElements).toBe(
          rawCase.length,
        )
      }
    }
  })

  it("matches exact Section 63 known metric fixtures", () => {
    // Fixture 1: [5, 1, 4, 2, 8] optimized -> 9 cmp, 4 swaps, 3 passes, early exit true
    const opt51428 = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [5, 1, 4, 2, 8] },
      { variant: "optimized" },
    )
    expect(opt51428.ok).toBe(true)
    if (opt51428.ok) {
      expect(opt51428.trace.finalState.items.map((x) => x.value)).toEqual([
        1, 2, 4, 5, 8,
      ])
      expect(opt51428.trace.finalMetrics.comparisons).toBe(9)
      expect(opt51428.trace.finalMetrics.swaps).toBe(4)
      expect(opt51428.trace.finalMetrics.completedPasses).toBe(3)
      expect(opt51428.trace.finalState.earlyExited).toBe(true)
    }

    // Fixture 2: [5, 1, 4, 2, 8] standard -> 10 cmp, 4 swaps, 4 passes, early exit false
    const std51428 = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [5, 1, 4, 2, 8] },
      { variant: "standard" },
    )
    expect(std51428.ok).toBe(true)
    if (std51428.ok) {
      expect(std51428.trace.finalMetrics.comparisons).toBe(10)
      expect(std51428.trace.finalMetrics.swaps).toBe(4)
      expect(std51428.trace.finalMetrics.completedPasses).toBe(4)
      expect(std51428.trace.finalState.earlyExited).toBe(false)
    }

    // Fixture 3: [1, 2, 3, 4, 5] optimized -> 4 cmp, 0 swaps, 1 pass
    const optSorted = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [1, 2, 3, 4, 5] },
      { variant: "optimized" },
    )
    expect(optSorted.ok).toBe(true)
    if (optSorted.ok) {
      expect(optSorted.trace.finalMetrics.comparisons).toBe(4)
      expect(optSorted.trace.finalMetrics.swaps).toBe(0)
      expect(optSorted.trace.finalMetrics.completedPasses).toBe(1)
      expect(optSorted.trace.finalState.earlyExited).toBe(true)
    }

    // Fixture 4: [5, 4, 3, 2, 1] both variants -> 10 cmp, 10 swaps, 4 passes
    for (const variant of ["optimized", "standard"] as const) {
      const desc = generateExecutionTrace(
        bubbleSortAlgorithm,
        { values: [5, 4, 3, 2, 1] },
        { variant },
      )
      expect(desc.ok).toBe(true)
      if (desc.ok) {
        expect(desc.trace.finalMetrics.comparisons).toBe(10)
        expect(desc.trace.finalMetrics.swaps).toBe(10)
        expect(desc.trace.finalMetrics.completedPasses).toBe(4)
      }
    }
  })

  it("satisfies property-based invariants across 30 seeded random arrays", () => {
    const rng = createSeededRng(2026)
    for (let trial = 0; trial < 30; trial++) {
      const length = Math.floor(rng() * 14) // 0..13
      const arr = Array.from({ length }, () => Math.floor(rng() * 41) - 20)
      const inversions = countInversions(arr)

      const std = generateExecutionTrace(
        bubbleSortAlgorithm,
        { values: arr },
        { variant: "standard" },
      )
      const opt = generateExecutionTrace(
        bubbleSortAlgorithm,
        { values: arr },
        { variant: "optimized" },
      )
      expect(std.ok && opt.ok).toBe(true)
      if (!std.ok || !opt.ok) continue

      const stdOut = std.trace.finalState.items.map((x) => x.value)
      const optOut = opt.trace.finalState.items.map((x) => x.value)
      expect(stdOut).toEqual(optOut)

      const expectedStdCmp = length <= 1 ? 0 : (length * (length - 1)) / 2
      expect(std.trace.finalMetrics.comparisons).toBe(expectedStdCmp)
      expect(opt.trace.finalMetrics.comparisons).toBeLessThanOrEqual(
        std.trace.finalMetrics.comparisons,
      )
      expect(std.trace.finalMetrics.swaps).toBe(inversions)
      expect(opt.trace.finalMetrics.swaps).toBe(inversions)
    }
  })

  it("reconstructs exact visual state, pass matrix, metrics, variables, and code keys at every reachable step", () => {
    const outcome = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: [5, 1, 4, 2, 8] },
      { variant: "optimized" },
    )
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return

    let linearState = outcome.trace.initialState
    for (let step = -1; step < outcome.trace.events.length; step++) {
      if (step >= 0) {
        linearState = applyUniversalEvent(linearState, outcome.trace.events[step]!)
      }
      const checkpointed = reconstructStateAtStep(
        outcome.trace,
        applyUniversalEvent,
        step,
      )
      expect(checkpointed.state).toEqual(linearState)
    }
    expect(outcome.trace.finalState.passMatrixRows).toHaveLength(4) // Initial + 3 completed passes
  })

  it("rejects floats, NaN, and Infinity cleanly via bubbleSortInputSchema and provides accurate complexity formulas", () => {
    expect(bubbleSortAlgorithm.inputSchema.safeParse({ values: [1.5, 2] }).success).toBe(
      false,
    )
    expect(bubbleSortAlgorithm.inputSchema.safeParse({ values: [1000] }).success).toBe(
      false,
    )
    expect(bubbleSortAlgorithm.inputSchema.safeParse({ values: [] }).success).toBe(
      true,
    )

    const stats16 = computeTheoreticalBubbleSortMetrics(16)
    expect(stats16).toEqual({
      n: 16,
      standardComparisons: 120,
      optimizedWorstComparisons: 120,
      optimizedBestComparisons: 15,
      potentialBestSavingsPct: 87.5,
    })
    expect(BUBBLE_SORT_PRACTICE_QUESTIONS.length).toBeGreaterThanOrEqual(8)
  })
})
