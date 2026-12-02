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
import { getSelectionSortSourceCode } from "./source-code"

export { getSelectionSortSourceCode }

export interface SelectionSortInput {
  values: number[]
}

export const SELECTION_SORT_GUIDED_INPUT = [64, 25, 12, 22, 11] as const
export const SELECTION_SORT_INSTABILITY_INPUT = [2, 2, 1] as const

export interface SelectionSortTheoreticalMetrics {
  n: number
  comparisons: number
  passes: number
  minSwaps: number
  maxSwaps: number
  bubbleWorstSwaps: number
}

export function computeTheoreticalSelectionSortMetrics(
  n: number,
): SelectionSortTheoreticalMetrics {
  const safeN = Math.max(0, Math.floor(n))
  if (safeN <= 1) {
    return {
      n: safeN,
      comparisons: 0,
      passes: 0,
      minSwaps: 0,
      maxSwaps: 0,
      bubbleWorstSwaps: 0,
    }
  }
  const comparisons = (safeN * (safeN - 1)) / 2
  return {
    n: safeN,
    comparisons,
    passes: safeN - 1,
    minSwaps: 0,
    maxSwaps: safeN - 1,
    bubbleWorstSwaps: comparisons,
  }
}

export interface SelectionSortPropertyRow {
  property: string
  selectionSort: string
  bubbleSort: string
  optimizedBubbleSort: string
}

export const SELECTION_SORT_PROPERTY_COMPARISON: readonly SelectionSortPropertyRow[] =
  [
    {
      property: "Best time",
      selectionSort: "O(n²)",
      bubbleSort: "O(n²)",
      optimizedBubbleSort: "O(n)",
    },
    {
      property: "Average time",
      selectionSort: "O(n²)",
      bubbleSort: "O(n²)",
      optimizedBubbleSort: "O(n²)",
    },
    {
      property: "Worst time",
      selectionSort: "O(n²)",
      bubbleSort: "O(n²)",
      optimizedBubbleSort: "O(n²)",
    },
    {
      property: "Worst swaps",
      selectionSort: "O(n) — at most n - 1",
      bubbleSort: "O(n²)",
      optimizedBubbleSort: "O(n²)",
    },
    {
      property: "Space",
      selectionSort: "O(1)",
      bubbleSort: "O(1)",
      optimizedBubbleSort: "O(1)",
    },
    {
      property: "Stable",
      selectionSort: "No",
      bubbleSort: "Yes",
      optimizedBubbleSort: "Yes",
    },
    {
      property: "Adaptive",
      selectionSort: "No",
      bubbleSort: "No",
      optimizedBubbleSort: "Yes",
    },
  ]

export interface SelectionSortPracticeQuestion {
  id: string
  topic: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const SELECTION_SORT_PRACTICE_QUESTIONS: readonly SelectionSortPracticeQuestion[] =
  [
    {
      id: "ss-q1",
      topic: "Comparison count",
      prompt:
        "How many comparisons does Selection Sort perform on an already sorted array of length n = 5?",
      options: [
        "10 — always n(n - 1) / 2 regardless of initial order",
        "4 — it detects the array is sorted on pass 1",
        "0 — no swaps are needed so scanning stops",
        "20 — n(n - 1) full comparisons",
      ],
      correctIndex: 0,
      explanation:
        "Selection Sort is non-adaptive: each pass must scan the entire remaining unsorted suffix to prove a[minIndex] is the minimum, always performing n(n - 1) / 2 comparisons.",
    },
    {
      id: "ss-q2",
      topic: "Minimum candidate update",
      prompt:
        "During a scan, when does Selection Sort update minIndex = j?",
      options: [
        "Only when a[j] < a[minIndex] strictly holds",
        "Whenever a[j] <= a[minIndex]",
        "Whenever a[j] > a[i]",
        "Once at the end of the outer loop",
      ],
      correctIndex: 0,
      explanation:
        "Strict less-than (<) picks the leftmost occurrence of the smallest value. Updating minIndex only tracks the candidate index; the swap happens once after the scan.",
    },
    {
      id: "ss-q3",
      topic: "Swap upper bound",
      prompt:
        "For an array of length n >= 2, what is the maximum number of element swaps Selection Sort performs?",
      options: [
        "At most n - 1 swaps (at most one swap per pass)",
        "n(n - 1) / 2 swaps on reverse-sorted input",
        "Exactly n swaps including pass n",
        "Zero unless duplicate elements exist",
      ],
      correctIndex: 0,
      explanation:
        "Selection Sort swaps at most once at the end of each of the n - 1 passes, bounding writes to O(n).",
    },
    {
      id: "ss-q4",
      topic: "Instability",
      prompt:
        "Why is canonical array-based Selection Sort unstable?",
      options: [
        "A long-distance swap can move a[i] past an equal element earlier than the selected minimum",
        "It uses a recursion stack that reverses duplicate order",
        "It compares adjacent pairs with >= instead of >",
        "Because n - 1 passes skip index 0",
      ],
      correctIndex: 0,
      explanation:
        "On [2#0, 2#1, 1], swapping index 0 (2#0) with index 2 (1) jumps 2#0 over 2#1, producing [1, 2#1, 2#0].",
    },
    {
      id: "ss-q5",
      topic: "Sorted prefix",
      prompt:
        "After k completed passes of Selection Sort on an array of length n, which region is guaranteed settled?",
      options: [
        "The first k elements a[0..k - 1] (sorted prefix)",
        "The last k elements a[n - k..n - 1] (sorted suffix)",
        "Only element a[k]",
        "None until pass n - 1 completes",
      ],
      correctIndex: 0,
      explanation:
        "Pass 1 places the global minimum at index 0, pass 2 places the next minimum at index 1, growing the sorted prefix from left to right.",
    },
    {
      id: "ss-q6",
      topic: "Self-swap guard",
      prompt:
        "When minIndex === i after scanning the unsorted suffix, what does canonical Selection Sort do?",
      options: [
        "Skips the swap because a[i] is already the minimum",
        "Swaps a[i] with a[i] anyway to increment writes",
        "Terminates the entire algorithm early",
        "Restarts from i = 0",
      ],
      correctIndex: 0,
      explanation:
        "Skipping unnecessary self-swaps avoids wasted memory writes while preserving the exact O(n²) comparison scan.",
    },
  ]

export const selectionSortInputSchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 128,
  minValue: -999,
  maxValue: 999,
  integerOnly: true,
})

function* executeSelectionSort(
  input: SelectionSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = [...input.values]
  const n = a.length

  yield ctx.record({
    type: "execution.started",
    payload: {
      inputSummary: `${n} integers`,
      elementCount: n,
    },
    locationKey: "initialize",
  })

  yield ctx.record({
    type: "variable.set",
    payload: { name: "n", value: n, scope: "selectionSort" },
    locationKey: "initialize",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "sortedPrefixLength", value: 0, scope: "selectionSort" },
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

  for (let i = 0; i < totalPossiblePasses; i++) {
    const passNumber = i + 1

    yield ctx.record({
      type: "pass.started",
      payload: {
        passNumber,
        totalPossiblePasses,
        unsortedEndIndex: n - 1,
      },
      locationKey: "outer_loop",
    })

    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: i, scope: "selectionSort" },
      locationKey: "outer_loop",
    })
    yield ctx.record({
      type: "pointer.move",
      payload: {
        name: "i",
        index: i,
        role: "boundary",
      },
      locationKey: "outer_loop",
    })
    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "unsorted-suffix",
        start: i,
        end: n - 1,
        label: "Unsorted suffix",
        tone: "active",
      },
      locationKey: "outer_loop",
    })

    let minIndex = i
    const initialCandidateVal = a[minIndex]!

    yield ctx.record({
      type: "candidate.initialized",
      payload: {
        passNumber,
        targetIndex: i,
        minIndex,
        minValue: initialCandidateVal,
      },
      locationKey: "initialize_minimum",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "minIndex", value: minIndex, scope: "selectionSort" },
      locationKey: "initialize_minimum",
    })
    yield ctx.record({
      type: "variable.set",
      payload: {
        name: "minValue",
        value: initialCandidateVal,
        scope: "selectionSort",
      },
      locationKey: "initialize_minimum",
    })
    yield ctx.record({
      type: "pointer.move",
      payload: {
        name: "min",
        index: minIndex,
        role: "pivot",
      },
      locationKey: "initialize_minimum",
    })

    for (let j = i + 1; j < n; j++) {
      yield ctx.record({
        type: "variable.set",
        payload: { name: "j", value: j, scope: "selectionSort" },
        locationKey: "inner_loop",
      })
      yield ctx.record({
        type: "pointer.move",
        payload: {
          name: "j",
          index: j,
          role: "secondary",
        },
        locationKey: "inner_loop",
      })

      const scannedValue = a[j]!
      const currentMinValue = a[minIndex]!
      const outcome: "lt" | "eq" | "gt" =
        scannedValue < currentMinValue
          ? "lt"
          : scannedValue > currentMinValue
            ? "gt"
            : "eq"

      yield ctx.record({
        type: "element.compare",
        payload: {
          leftIndex: j,
          rightIndex: minIndex,
          leftValue: scannedValue,
          rightValue: currentMinValue,
          outcome,
        },
        metricDeltas: {
          comparisons: 1,
          reads: 2,
          iterations: 1,
        },
        locationKey: "compare_candidate",
      })

      const shouldUpdate = scannedValue < currentMinValue
      yield ctx.record({
        type: "comparison.resolved",
        payload: {
          leftIndex: j,
          rightIndex: minIndex,
          leftValue: scannedValue,
          rightValue: currentMinValue,
          swapRequired: shouldUpdate,
        },
        explanation: {
          key: "comparison.resolved",
          summary: shouldUpdate
            ? `${scannedValue} < ${currentMinValue}: new minimum candidate at index ${j}.`
            : `${scannedValue} >= ${currentMinValue}: keep minIndex = ${minIndex}.`,
        },
        locationKey: "compare_candidate",
      })

      if (shouldUpdate) {
        const previousMinIndex = minIndex
        const previousMinValue = currentMinValue
        minIndex = j

        yield ctx.record({
          type: "candidate.updated",
          payload: {
            passNumber,
            targetIndex: i,
            previousMinIndex,
            previousMinValue,
            newMinIndex: minIndex,
            newMinValue: scannedValue,
          },
          metricDeltas: { candidateUpdates: 1 },
          locationKey: "update_minimum",
        })
        yield ctx.record({
          type: "variable.set",
          payload: { name: "minIndex", value: minIndex, scope: "selectionSort" },
          locationKey: "update_minimum",
        })
        yield ctx.record({
          type: "variable.set",
          payload: {
            name: "minValue",
            value: scannedValue,
            scope: "selectionSort",
          },
          locationKey: "update_minimum",
        })
        yield ctx.record({
          type: "pointer.move",
          payload: {
            name: "min",
            index: minIndex,
            role: "pivot",
          },
          locationKey: "update_minimum",
        })
      } else {
        yield ctx.record({
          type: "candidate.retained",
          payload: {
            passNumber,
            minIndex,
            minValue: currentMinValue,
            scannedIndex: j,
            scannedValue,
          },
          locationKey: "compare_candidate",
        })
      }
    }

    const swapRequired = minIndex !== i
    const confirmedMinValue = a[minIndex]!

    yield ctx.record({
      type: "selection.completed",
      payload: {
        passNumber,
        targetIndex: i,
        minIndex,
        minValue: confirmedMinValue,
        swapRequired,
      },
      locationKey: "check_swap",
    })

    let swappedInPass = false
    let selectedSwap: [number, number] | null = null

    if (swapRequired) {
      const targetVal = a[i]!
      ;[a[i], a[minIndex]] = [confirmedMinValue, targetVal]
      swappedInPass = true
      selectedSwap = [i, minIndex]

      yield ctx.record({
        type: "element.swap",
        payload: {
          leftIndex: i,
          rightIndex: minIndex,
          leftValue: targetVal,
          rightValue: confirmedMinValue,
        },
        metricDeltas: {
          swaps: 1,
          reads: 2,
          writes: 2,
        },
        isCheckpointHint: true,
        locationKey: "swap",
      })
      yield ctx.record({
        type: "pointer.move",
        payload: {
          name: "min",
          index: i,
          role: "primary",
        },
        locationKey: "swap",
      })
    } else {
      yield ctx.record({
        type: "swap.skipped",
        payload: {
          passNumber,
          index: i,
          value: confirmedMinValue,
          reason: `minIndex (${minIndex}) matches target index i (${i}); no self-swap needed.`,
        },
        metricDeltas: { skippedSwaps: 1 },
        locationKey: "check_swap",
      })
    }

    const sortedPrefixLength = i + 1
    yield ctx.record({
      type: "range.completed",
      payload: {
        sortedFromIndex: n,
        settledIndex: i,
        sortedPrefixLength,
      },
      locationKey: "complete_pass",
    })
    yield ctx.record({
      type: "variable.set",
      payload: {
        name: "sortedPrefixLength",
        value: sortedPrefixLength,
        scope: "selectionSort",
      },
      locationKey: "complete_pass",
    })
    yield ctx.record({
      type: "pass.completed",
      payload: {
        passNumber,
        swappedInPass,
        sortedFromIndex: n,
        sortedPrefixLength,
        selectedSwap,
        snapshot: [...a],
      },
      isCheckpointHint: true,
      locationKey: "complete_pass",
    })
  }

  yield ctx.record({
    type: "range.clear",
    payload: { id: "unsorted-suffix" },
    locationKey: "return",
  })
  yield ctx.record({
    type: "range.completed",
    payload: {
      sortedFromIndex: 0,
      settledIndex: n - 1,
      sortedPrefixLength: n,
    },
    locationKey: "return",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "sortedPrefixLength", value: n, scope: "selectionSort" },
    locationKey: "return",
  })
  yield ctx.record({
    type: "execution.completed",
    payload: {
      summary: `Selection Sort completed: [${a.join(", ")}].`,
      completedIndices: Array.from({ length: n }, (_, idx) => idx),
    },
    locationKey: "return",
  })
}

export const selectionSortAlgorithm: AlgorithmDefinition<
  SelectionSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "selection-sort",
  version: 1,
  isFixture: false,
  name: "Selection Sort",
  category: "sorting",
  description:
    "Repeatedly scan the unsorted suffix to find the minimum candidate and swap it into the sorted prefix.",
  difficulty: "beginner",
  inputSchema: selectionSortInputSchema,
  defaultInput: { values: [64, 25, 12, 22, 11, 45, 7, 30] },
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
  supportedRenderers: [
    "array-bars",
    "array-cells",
    "pass-matrix",
    "candidate-history",
  ],
  metricKeys: [
    "comparisons",
    "swaps",
    "candidateUpdates",
    "settledElements",
    "completedPasses",
    "skippedSwaps",
    "reads",
    "writes",
  ],
  complexity: {
    bestTime: "O(n²)",
    averageTime: "O(n²)",
    worstTime: "O(n²)",
    auxiliarySpace: "O(1) algorithm",
    stable: false,
    inPlace: true,
    adaptive: false,
    recursive: false,
    assumptions: [
      "Always performs n(n - 1) / 2 comparisons even when the array is already sorted (non-adaptive).",
      "Canonical swap a[i] <-> a[minIndex] jumps across intervening elements, making array Selection Sort unstable.",
      "O(1) auxiliary space describes the canonical algorithm variables, excluding visualization history buffers.",
    ],
    explanation:
      "Each pass scans the entire remaining suffix to confirm the minimum element, performing at most one swap per pass (n - 1 swaps max).",
  },
  sourceCode: getSelectionSortSourceCode(),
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
      "Track the minimum candidate index (minIndex) across unsorted suffix scans.",
      "Contrast Selection Sort's O(n) worst-case swaps against Bubble Sort's O(n²) swaps.",
      "Demonstrate instability via long-distance swaps on duplicate keys such as [2, 2, 1].",
    ],
    relatedAlgorithmIds: ["bubble-sort"],
    roadmapNodeIds: ["sorting-basics"],
    practiceExerciseIds: [
      "selection-sort-candidate-predict",
      "selection-sort-minimum-pick",
      "selection-sort-pass-predict",
      "selection-sort-quiz",
    ],
    passiveReplayAwardsXp: false,
  },
  createInitialState(input) {
    return createInitialArrayState(input.values, "Selection Sort ready.")
  },
  reduce: applyUniversalEvent,
  execute: executeSelectionSort,
}
