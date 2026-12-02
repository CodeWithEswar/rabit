import type {
  AlgorithmDefinition,
  ExecutionContextInterface,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createNumericArraySchema } from "../../../validation/input-validation"
import {
  getBubbleSortSourceCode,
  type BubbleSortVariant,
} from "./source-code"

export type { BubbleSortVariant }
export { getBubbleSortSourceCode }

export interface BubbleSortInput {
  values: number[]
}

export const BUBBLE_SORT_GUIDED_INPUT = [5, 1, 4, 2, 8] as const
export const BUBBLE_SORT_STABILITY_INPUT = [4, 2, 4, 2] as const

export interface BubbleSortTheoreticalMetrics {
  n: number
  standardComparisons: number
  optimizedWorstComparisons: number
  optimizedBestComparisons: number
  potentialBestSavingsPct: number
}

export function computeTheoreticalBubbleSortMetrics(
  n: number,
): BubbleSortTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  if (safeN <= 1) {
    return {
      n: safeN,
      standardComparisons: 0,
      optimizedWorstComparisons: 0,
      optimizedBestComparisons: 0,
      potentialBestSavingsPct: 0,
    }
  }
  const standard = (safeN * (safeN - 1)) / 2
  const bestOpt = safeN - 1
  const savingsPct =
    standard > 0
      ? Number((((standard - bestOpt) / standard) * 100).toFixed(2))
      : 0
  return {
    n: safeN,
    standardComparisons: standard,
    optimizedWorstComparisons: standard,
    optimizedBestComparisons: bestOpt,
    potentialBestSavingsPct: savingsPct,
  }
}

export function countInversions(values: readonly number[]): number {
  let count = 0
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      if (values[i]! > values[j]!) {
        count += 1
      }
    }
  }
  return count
}

export interface BubbleSortPracticeQuestion {
  id: string
  topic: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const BUBBLE_SORT_PRACTICE_QUESTIONS: readonly BubbleSortPracticeQuestion[] =
  [
    {
      id: "bs-q1",
      topic: "Adjacent comparisons",
      prompt:
        "During inner pass i, which pair of elements does Bubble Sort compare at inner index j?",
      options: [
        "a[j] and a[j + 1]",
        "a[i] and a[j]",
        "a[0] and a[n - 1]",
        "a[j] and a[n - i - 1]",
      ],
      correctIndex: 0,
      explanation:
        "Bubble Sort inspects strictly adjacent indices j and j + 1 within the unsorted prefix.",
    },
    {
      id: "bs-q2",
      topic: "Stability & swap condition",
      prompt:
        "What happens when Bubble Sort compares two equal adjacent values a[j] === a[j + 1]?",
      options: [
        "They are not swapped, preserving original relative order",
        "They are swapped on odd passes only",
        "Execution immediately terminates early",
        "The left element is overwritten",
      ],
      correctIndex: 0,
      explanation:
        "Because Bubble Sort uses a strict > comparison, equal items never exchange positions, making it stable.",
    },
    {
      id: "bs-q3",
      topic: "Sorted suffix",
      prompt:
        "After k completed passes on an array of length n, which part of the array is guaranteed settled?",
      options: [
        "The last k elements (sorted suffix)",
        "The first k elements (sorted prefix)",
        "Only index 0",
        "Nothing until the final pass finishes",
      ],
      correctIndex: 0,
      explanation:
        "Each complete pass bubbles the largest remaining unsorted element to index n - i - 1 at the right end.",
    },
    {
      id: "bs-q4",
      topic: "Early termination",
      prompt:
        "When does Optimized Bubble Sort exit early before running all n - 1 outer passes?",
      options: [
        "When an entire inner pass finishes with swapped === false",
        "Immediately after the first swap in a pass",
        "Whenever any two adjacent elements are equal",
        "After sorting half of the array",
      ],
      correctIndex: 0,
      explanation:
        "Zero swaps across all adjacent pairs in a pass proves every pair satisfies a[j] <= a[j + 1], so the array is sorted.",
    },
    {
      id: "bs-q5",
      topic: "Best-case complexity",
      prompt:
        "What is the best-case time complexity of Optimized Bubble Sort on an already sorted array of length n ≥ 2?",
      options: ["O(n)", "O(1)", "O(n log n)", "O(n²)"],
      correctIndex: 0,
      explanation:
        "Pass 1 executes n - 1 comparisons and 0 swaps, then triggers early termination in O(n) time.",
    },
    {
      id: "bs-q6",
      topic: "Worst-case complexity",
      prompt:
        "What is the worst-case time complexity and exact comparison count for n distinct elements?",
      options: [
        "O(n²) with n(n - 1) / 2 comparisons",
        "O(n) with n - 1 comparisons",
        "O(n log n) with n log2 n comparisons",
        "O(n²) with n² comparisons",
      ],
      correctIndex: 0,
      explanation:
        "Sum of inner-loop steps is (n-1) + (n-2) + ... + 1 = n(n-1)/2, even on optimized Bubble Sort when input is reversed.",
    },
    {
      id: "bs-q7",
      topic: "Inversion count",
      prompt:
        "For any input array, how many total swaps does Bubble Sort perform?",
      options: [
        "Exactly the number of initial inversions in the array",
        "Always equal to n(n - 1) / 2",
        "Always half the number of comparisons",
        "Zero unless the array contains negative values",
      ],
      correctIndex: 0,
      explanation:
        "Each adjacent swap resolves strictly one out-of-order pair (inversion), so total swaps equal the initial inversion count.",
    },
    {
      id: "bs-q8",
      topic: "In-place behavior",
      prompt:
        "What is the auxiliary space complexity of the canonical Bubble Sort algorithm itself?",
      options: ["O(1)", "O(n)", "O(log n)", "O(n²)"],
      correctIndex: 0,
      explanation:
        "Canonical Bubble Sort uses only scalar loop indices and swap temporaries — O(1) auxiliary space (excluding visualization history).",
    },
  ]

export const bubbleSortInputSchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 128,
  minValue: -999,
  maxValue: 999,
  integerOnly: true,
})

function* executeBubbleSort(
  input: BubbleSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
  variantParam?: string,
): Generator<ExecutionEvent, void, void> {
  const variant: BubbleSortVariant =
    variantParam === "standard" ? "standard" : "optimized"
  const optimized = variant === "optimized"
  const a = [...input.values]
  const n = a.length

  yield ctx.record({
    type: "execution.started",
    payload: {
      inputSummary: `${n} integers (${variant})`,
      elementCount: n,
    },
    locationKey: "initialize",
  })

  yield ctx.record({
    type: "variable.set",
    payload: { name: "n", value: n, scope: "bubbleSort" },
    locationKey: "initialize",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "sortedFromIndex", value: n, scope: "bubbleSort" },
    locationKey: "initialize",
  })

  if (n <= 1) {
    yield ctx.record({
      type: "execution.completed",
      payload: {
        summary:
          n === 0
            ? "Empty array is trivially sorted (0 comparisons, 0 swaps)."
            : "Single-element array is already sorted (0 comparisons, 0 swaps).",
        completedIndices: n === 1 ? [0] : [],
      },
      locationKey: "return",
    })
    return
  }

  const totalPossiblePasses = n - 1
  const totalStandardComparisons = (n * (n - 1)) / 2
  let actualComparisons = 0

  for (let i = 0; i < totalPossiblePasses; i++) {
    const passNumber = i + 1
    const unsortedEndIndex = n - i - 1

    yield ctx.record({
      type: "pass.started",
      payload: {
        passNumber,
        totalPossiblePasses,
        unsortedEndIndex,
      },
      locationKey: "outer_loop",
    })

    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: i, scope: "bubbleSort" },
      locationKey: "outer_loop",
    })

    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "unsorted-prefix",
        start: 0,
        end: unsortedEndIndex,
        label: "Unsorted region",
        tone: "active",
      },
      locationKey: "outer_loop",
    })

    let swapped = false
    if (optimized) {
      yield ctx.record({
        type: "variable.set",
        payload: { name: "swapped", value: false, scope: "bubbleSort" },
        locationKey: "reset_swapped",
      })
    }

    for (let j = 0; j < n - i - 1; j++) {
      yield ctx.record({
        type: "pointer.move",
        payload: { name: "j", index: j, role: "primary" },
        locationKey: "inner_loop",
      })
      yield ctx.record({
        type: "pointer.move",
        payload: { name: "j+1", index: j + 1, role: "secondary" },
        locationKey: "inner_loop",
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "j", value: j, scope: "bubbleSort" },
        locationKey: "inner_loop",
      })

      const leftVal = a[j]!
      const rightVal = a[j + 1]!

      yield ctx.record({
        type: "element.read",
        payload: { index: j, value: leftVal },
        locationKey: "compare",
        metricDeltas: { reads: 1 },
      })
      yield ctx.record({
        type: "element.read",
        payload: { index: j + 1, value: rightVal },
        locationKey: "compare",
        metricDeltas: { reads: 1 },
      })

      yield ctx.record({
        type: "variable.set",
        payload: { name: "a[j]", value: leftVal, scope: "bubbleSort" },
        locationKey: "compare",
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "a[j+1]", value: rightVal, scope: "bubbleSort" },
        locationKey: "compare",
      })

      const outcome =
        leftVal > rightVal ? "gt" : leftVal < rightVal ? "lt" : "eq"
      const swapRequired = leftVal > rightVal
      actualComparisons += 1

      yield ctx.record({
        type: "element.compare",
        payload: {
          leftIndex: j,
          rightIndex: j + 1,
          leftValue: leftVal,
          rightValue: rightVal,
          outcome,
        },
        locationKey: "compare",
        metricDeltas: { comparisons: 1, iterations: 1 },
      })

      yield ctx.record({
        type: "comparison.resolved",
        payload: {
          leftIndex: j,
          rightIndex: j + 1,
          leftValue: leftVal,
          rightValue: rightVal,
          swapRequired,
        },
        locationKey: "compare",
      })

      if (swapRequired) {
        a[j] = rightVal
        a[j + 1] = leftVal
        yield ctx.record({
          type: "element.swap",
          payload: {
            leftIndex: j,
            rightIndex: j + 1,
            leftValue: leftVal,
            rightValue: rightVal,
          },
          locationKey: "swap",
          metricDeltas: { swaps: 1, writes: 2 },
        })
        swapped = true
        if (optimized) {
          yield ctx.record({
            type: "variable.set",
            payload: { name: "swapped", value: true, scope: "bubbleSort" },
            locationKey: "set_swapped",
          })
        }
      }
    }

    // Inner loop done: prevent stale out-of-bounds references on j / a[j]
    yield ctx.record({
      type: "variable.set",
      payload: { name: "j", value: "n/a", scope: "bubbleSort" },
      locationKey: "complete_pass",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "a[j]", value: "n/a", scope: "bubbleSort" },
      locationKey: "complete_pass",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "a[j+1]", value: "n/a", scope: "bubbleSort" },
      locationKey: "complete_pass",
    })

    const sortedFromIndex = n - i - 1
    yield ctx.record({
      type: "range.completed",
      payload: {
        sortedFromIndex,
        settledIndex: sortedFromIndex,
      },
      locationKey: "complete_pass",
    })
    yield ctx.record({
      type: "variable.set",
      payload: {
        name: "sortedFromIndex",
        value: sortedFromIndex,
        scope: "bubbleSort",
      },
      locationKey: "complete_pass",
    })

    yield ctx.record({
      type: "pass.completed",
      payload: {
        passNumber,
        swappedInPass: swapped,
        sortedFromIndex,
        snapshot: [...a],
      },
      locationKey: "complete_pass",
      isCheckpointHint: true,
    })

    if (optimized && !swapped) {
      const saved = Math.max(0, totalStandardComparisons - actualComparisons)
      yield ctx.record({
        type: "range.clear",
        payload: { id: "unsorted-prefix" },
        locationKey: "check_early_exit",
      })
      yield ctx.record({
        type: "execution.early_exit",
        payload: {
          passNumber,
          comparisonsSavedVsStandard: saved,
          reason:
            "No swaps were required in this pass. The array is already sorted, so the remaining passes can be skipped.",
        },
        locationKey: "break",
        isCheckpointHint: true,
      })
      break
    }
  }

  yield ctx.record({
    type: "range.clear",
    payload: { id: "unsorted-prefix" },
    locationKey: "return",
  })

  yield ctx.record({
    type: "variable.set",
    payload: { name: "sortedFromIndex", value: 0, scope: "bubbleSort" },
    locationKey: "return",
  })

  yield ctx.record({
    type: "execution.completed",
    payload: {
      summary: `Bubble Sort (${variant}) completed: [${a.join(", ")}].`,
      completedIndices: Array.from({ length: n }, (_, idx) => idx),
    },
    locationKey: "return",
  })
}

export const bubbleSortAlgorithm: AlgorithmDefinition<
  BubbleSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "bubble-sort",
  version: 1,
  isFixture: false,
  name: "Bubble Sort",
  category: "sorting",
  description:
    "Repeatedly compare adjacent elements and swap them when they are in the wrong order.",
  difficulty: "beginner",
  defaultVariant: "optimized",
  variants: [
    {
      id: "optimized",
      label: "Optimized (early exit)",
      description:
        "Tracks swaps per pass and terminates immediately when a full pass makes zero swaps.",
    },
    {
      id: "standard",
      label: "Standard",
      description:
        "Runs all n - 1 outer passes unconditionally without early termination.",
    },
  ],
  inputSchema: bubbleSortInputSchema,
  defaultInput: { values: [5, 1, 4, 2, 8, 3, 7, 6] },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array integers",
      description: "Comma-separated integers (-999 to 999, 0 to 128 items).",
      minLength: 0,
      maxLength: 128,
      minValue: -999,
      maxValue: 999,
    },
  ],
  supportedPresets: [
    "random",
    "ascending",
    "descending",
    "nearly-sorted",
    "all-equal",
    "few-unique",
    "negative",
    "mixed",
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
  },
  rendererId: "array-bars",
  supportedRenderers: ["array-bars", "array-cells", "pass-matrix"],
  metricKeys: [
    "comparisons",
    "swaps",
    "completedPasses",
    "settledElements",
    "reads",
    "writes",
  ],
  complexity: {
    bestTime: "O(n) optimized · O(n²) standard",
    averageTime: "O(n²)",
    worstTime: "O(n²)",
    auxiliarySpace: "O(1) algorithm",
    stable: true,
    inPlace: true,
    adaptive: true,
    recursive: false,
    assumptions: [
      "Adaptive O(n) best case applies to the optimized early-exit variant on already sorted input.",
      "O(1) auxiliary space describes the canonical in-place algorithm, excluding visualization trace storage.",
    ],
    explanation:
      "Each complete pass bubbles the largest unsorted value into its settled suffix slot. Equal adjacent elements are never swapped.",
  },
  sourceCode: getBubbleSortSourceCode("optimized"),
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: false,
    supportsCallStack: false,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  learning: {
    docArticleKeys: [
      "docs.algorithms.sorting.fundamentals",
      "docs.data-structures.arrays.introduction",
      "docs.algorithms.complexity.asymptotic-notation",
    ],
    learningObjectives: [
      "Trace adjacent element comparisons and pass-by-pass sorted suffix growth.",
      "Distinguish standard Bubble Sort O(n²) best case from early-exit adaptive O(n).",
      "Verify comparison stability via strict greater-than (>) comparisons on duplicate values.",
    ],
    relatedAlgorithmIds: ["selection-sort"],
    roadmapNodeIds: ["sorting-basics"],
    practiceExerciseIds: ["bubble-sort-next-step", "bubble-sort-pass-predict", "bubble-sort-quiz"],
    passiveReplayAwardsXp: false,
  },
  createInitialState(input, _seed, variant) {
    return createInitialArrayState(
      input.values,
      `Bubble Sort (${variant ?? "optimized"}) ready.`,
      variant ?? "optimized",
    )
  },
  reduce: applyUniversalEvent,
  execute: executeBubbleSort,
}
