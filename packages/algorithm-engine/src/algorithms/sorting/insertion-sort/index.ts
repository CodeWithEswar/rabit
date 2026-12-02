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
  computeInversionCount,
  computeTheoreticalInsertionSortMetrics,
  INSERTION_SORT_GUIDED_INPUT,
  INSERTION_SORT_NEARLY_SORTED_DEMO,
  INSERTION_SORT_PROPERTY_COMPARISON,
  INSERTION_SORT_STABILITY_DEMO,
} from "./complexity"
import {
  INSERTION_SORT_LEARNING_METADATA,
  INSERTION_SORT_PRACTICE_QUESTIONS,
} from "./learning"
import { getInsertionSortSourceCode } from "./source-code"

export {
  computeInversionCount,
  computeTheoreticalInsertionSortMetrics,
  getInsertionSortSourceCode,
  INSERTION_SORT_GUIDED_INPUT,
  INSERTION_SORT_LEARNING_METADATA,
  INSERTION_SORT_NEARLY_SORTED_DEMO,
  INSERTION_SORT_PRACTICE_QUESTIONS,
  INSERTION_SORT_PROPERTY_COMPARISON,
  INSERTION_SORT_STABILITY_DEMO,
}
export type { InsertionSortTheoreticalMetrics, SortingComparisonPropertyRow } from "./complexity"
export type { InsertionSortPracticeQuestion } from "./learning"

import { executeInsertionSortKernel } from "./kernel"

export interface InsertionSortInput {
  values: number[]
}

export const insertionSortInputSchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 128,
  minValue: -999,
  maxValue: 999,
  integerOnly: true,
})

function* executeInsertionSort(
  input: InsertionSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const items = input.values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))
  yield* executeInsertionSortKernel({
    items,
    ctx,
    emitLifecycleEvents: true,
    metricMode: "standalone",
  })
}

export const insertionSortAlgorithm: AlgorithmDefinition<
  InsertionSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "insertion-sort",
  version: 1,
  isFixture: false,
  name: "Insertion Sort",
  category: "sorting",
  description:
    "Build a sorted sequence one element at a time by extracting a key, shifting larger elements right, and inserting it into the open slot.",
  difficulty: "beginner",
  inputSchema: insertionSortInputSchema,
  defaultInput: { values: [...INSERTION_SORT_GUIDED_INPUT] },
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
    "almost-sorted",
    "single-misplaced",
    "stability-demo",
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
    "insertion-history",
  ],
  metricKeys: [
    "comparisons",
    "shifts",
    "insertions",
    "writes",
    "reads",
    "completedPasses",
    "settledElements",
  ],
  complexity: {
    bestTime: "O(n)",
    averageTime: "O(n²)",
    worstTime: "O(n²)",
    auxiliarySpace: "O(1) algorithm",
    stable: true,
    inPlace: true,
    adaptive: true,
    online: true,
    recursive: false,
    assumptions: [
      "Shift-based implementation performs I rightward shifts where I is the array's initial inversion count, plus (n - 1) key insertions.",
      "Strict greater-than comparisons (a[j] > key) stop before equal elements, preserving original duplicate ordering (stability).",
      "O(1) auxiliary space describes the canonical algorithm variables (key, i, j), excluding defensive copies and trace history buffers.",
    ],
    explanation:
      "Each pass lifts the next unsorted value into a temporary key variable, shifts larger predecessors right to open the insertion slot, and writes the key once positioned.",
  },
  sourceCode: getInsertionSortSourceCode(),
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
  learning: INSERTION_SORT_LEARNING_METADATA,
  createInitialState(input) {
    return {
      ...createInitialArrayState(input.values, "Insertion Sort ready."),
      supportsKeyExtraction: true,
    }
  },
  reduce: applyUniversalEvent,
  execute: executeInsertionSort,
}
