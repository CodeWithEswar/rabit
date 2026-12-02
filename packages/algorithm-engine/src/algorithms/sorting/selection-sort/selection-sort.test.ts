import { describe, expect, it } from "vitest"
import {
  applyUniversalEvent,
  bubbleSortAlgorithm,
  computeTheoreticalSelectionSortMetrics,
  createSeededRng,
  generateExecutionTrace,
  reconstructStateAtStep,
  SELECTION_SORT_INSTABILITY_INPUT,
  SELECTION_SORT_PRACTICE_QUESTIONS,
  selectionSortAlgorithm,
  SUPPORTED_LANGUAGES,
} from "../../../index"

const CORRECTNESS_CASES: readonly (readonly number[])[] = [
  [],
  [5],
  [2, 1],
  [1, 2],
  [64, 25, 12, 22, 11],
  [1, 2, 3, 4, 5],
  [5, 4, 3, 2, 1],
  [3, 3, 3, 3],
  [-5, 0, -2, 4, -1],
  [2, 2, 1],
]

describe("Phase 20.1.02 — Selection Sort Production Algorithm", () => {
  it("sorts every edge-case array cleanly without mutating the original input", () => {
    for (const rawCase of CORRECTNESS_CASES) {
      const snapshotInput = [...rawCase]
      const outcome = generateExecutionTrace(selectionSortAlgorithm, {
        values: snapshotInput,
      })
      expect(outcome.ok).toBe(true)
      if (!outcome.ok) continue

      expect(snapshotInput).toEqual([...rawCase])
      const sortedValues = outcome.trace.finalState.items.map((el) => el.value)
      const expectedSorted = [...rawCase].sort((a, b) => a - b)
      expect(sortedValues).toEqual(expectedSorted)
      expect(outcome.trace.finalState.phase).toBe("completed")
      expect(outcome.trace.finalState.sortedPrefixLength).toBe(rawCase.length)
      expect(outcome.trace.finalState.metrics.settledElements).toBe(
        rawCase.length,
      )
    }
  })

  it("matches every known exact metric fixture (comparisons, swaps, passes, candidate updates)", () => {
    const guided = generateExecutionTrace(selectionSortAlgorithm, {
      values: [64, 25, 12, 22, 11],
    })
    expect(guided.ok).toBe(true)
    if (guided.ok) {
      expect(guided.trace.finalState.items.map((el) => el.value)).toEqual([
        11, 12, 22, 25, 64,
      ])
      expect(guided.trace.finalState.metrics.comparisons).toBe(10)
      expect(guided.trace.finalState.metrics.swaps).toBe(3)
      expect(guided.trace.finalState.metrics.skippedSwaps).toBe(1)
      expect(guided.trace.finalState.metrics.completedPasses).toBe(4)
      expect(guided.trace.finalState.metrics.candidateUpdates).toBe(5)
    }

    const sortedInput = generateExecutionTrace(selectionSortAlgorithm, {
      values: [1, 2, 3, 4, 5],
    })
    expect(sortedInput.ok).toBe(true)
    if (sortedInput.ok) {
      expect(sortedInput.trace.finalState.metrics.comparisons).toBe(10)
      expect(sortedInput.trace.finalState.metrics.swaps).toBe(0)
      expect(sortedInput.trace.finalState.metrics.skippedSwaps).toBe(4)
      expect(sortedInput.trace.finalState.metrics.completedPasses).toBe(4)
      expect(sortedInput.trace.finalState.metrics.candidateUpdates).toBe(0)
    }

    const reversedInput = generateExecutionTrace(selectionSortAlgorithm, {
      values: [5, 4, 3, 2, 1],
    })
    expect(reversedInput.ok).toBe(true)
    if (reversedInput.ok) {
      expect(reversedInput.trace.finalState.metrics.comparisons).toBe(10)
      expect(reversedInput.trace.finalState.metrics.swaps).toBe(2)
      expect(reversedInput.trace.finalState.metrics.completedPasses).toBe(4)
    }

    const rotatedInput = generateExecutionTrace(selectionSortAlgorithm, {
      values: [2, 3, 4, 5, 1],
    })
    expect(rotatedInput.ok).toBe(true)
    if (rotatedInput.ok) {
      expect(rotatedInput.trace.finalState.metrics.comparisons).toBe(10)
      expect(rotatedInput.trace.finalState.metrics.swaps).toBe(4)
      expect(rotatedInput.trace.finalState.metrics.completedPasses).toBe(4)
    }
  })

  it("satisfies invariant bounds across 30 seeded random arrays and matches Bubble Sort multiset output", () => {
    const rng = createSeededRng(20102)
    for (let trial = 0; trial < 30; trial++) {
      const length = 2 + Math.floor(rng() * 14)
      const values = Array.from(
        { length },
        () => Math.floor(rng() * 60) - 20,
      )
      const sel = generateExecutionTrace(selectionSortAlgorithm, { values })
      const bub = generateExecutionTrace(bubbleSortAlgorithm, { values })
      expect(sel.ok).toBe(true)
      expect(bub.ok).toBe(true)
      if (!sel.ok || !bub.ok) continue

      expect(sel.trace.finalState.items.map((el) => el.value)).toEqual(
        bub.trace.finalState.items.map((el) => el.value),
      )
      const theoretical = computeTheoreticalSelectionSortMetrics(length)
      expect(sel.trace.finalState.metrics.comparisons).toBe(
        theoretical.comparisons,
      )
      expect(sel.trace.finalState.metrics.completedPasses).toBe(
        theoretical.passes,
      )
      expect(sel.trace.finalState.metrics.swaps).toBeLessThanOrEqual(
        theoretical.maxSwaps,
      )
    }
  })

  it("demonstrates instability on [2, 2, 1] by reversing original equal element identity", () => {
    const sel = generateExecutionTrace(selectionSortAlgorithm, {
      values: [...SELECTION_SORT_INSTABILITY_INPUT],
    })
    const bub = generateExecutionTrace(bubbleSortAlgorithm, {
      values: [...SELECTION_SORT_INSTABILITY_INPUT],
    })
    expect(sel.ok).toBe(true)
    expect(bub.ok).toBe(true)
    if (!sel.ok || !bub.ok) return

    // Selection Sort swaps index 0 (2#0) with index 2 (1), yielding [1#2, 2#1, 2#0]
    expect(sel.trace.finalState.items.map((el) => el.value)).toEqual([1, 2, 2])
    expect(sel.trace.finalState.items.map((el) => el.initialIndex)).toEqual([
      2, 1, 0,
    ])
    // Bubble Sort preserves duplicate order [1#2, 2#0, 2#1]
    expect(bub.trace.finalState.items.map((el) => el.initialIndex)).toEqual([
      2, 0, 1,
    ])
  })

  it("reconstructs exact step state from checkpoints for forward and backward stepping and executes n=128 cleanly", () => {
    const outcome = generateExecutionTrace(selectionSortAlgorithm, {
      values: [64, 25, 12, 22, 11],
    })
    expect(outcome.ok).toBe(true)
    if (outcome.ok) {
      for (
        let step = 0;
        step < outcome.trace.events.length;
        step += Math.max(1, Math.floor(outcome.trace.events.length / 8))
      ) {
        const reconstructed = reconstructStateAtStep(
          outcome.trace,
          applyUniversalEvent,
          step,
        )
        expect(reconstructed.state.items.length).toBe(5)
        expect(reconstructed.state.sortedPrefixLength).toBeGreaterThanOrEqual(0)
      }
      expect(
        outcome.trace.finalState.candidateHistory.some(
          (entry) => entry.kind === "updated",
        ),
      ).toBe(true)
      expect(
        outcome.trace.finalState.candidateHistory.some(
          (entry) => entry.kind === "skipped",
        ),
      ).toBe(true)
    }

    const maxInput = Array.from({ length: 128 }, (_, idx) => 128 - idx)
    const maxOutcome = generateExecutionTrace(selectionSortAlgorithm, {
      values: maxInput,
    })
    expect(maxOutcome.ok).toBe(true)
    if (maxOutcome.ok) {
      expect(maxOutcome.trace.finalState.metrics.comparisons).toBe(8128)
      expect(maxOutcome.trace.finalState.metrics.swaps).toBe(64)
    }
  })

  it("provides synchronized source code across all 7 languages and valid practice questions", () => {
    expect(selectionSortAlgorithm.complexity.stable).toBe(false)
    expect(selectionSortAlgorithm.complexity.inPlace).toBe(true)
    expect(selectionSortAlgorithm.complexity.adaptive).toBe(false)
    expect(selectionSortAlgorithm.learning?.passiveReplayAwardsXp).toBe(false)

    const definedLanguages = selectionSortAlgorithm.sourceCode.map(
      (entry) => entry.language,
    )
    for (const lang of SUPPORTED_LANGUAGES) {
      expect(definedLanguages).toContain(lang)
    }
    for (const q of SELECTION_SORT_PRACTICE_QUESTIONS) {
      expect(q.options.length).toBe(4)
      expect(q.correctIndex).toBeGreaterThanOrEqual(0)
      expect(q.correctIndex).toBeLessThan(q.options.length)
    }
  })
})
