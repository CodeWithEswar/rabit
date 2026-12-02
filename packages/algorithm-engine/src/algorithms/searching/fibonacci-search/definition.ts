import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialFibonacciSearchState } from "../../../structures/search/fibonacci-search-reducer"
import { FIBONACCI_SEARCH_COMPLEXITY } from "./complexity"
import { executeFibonacciSearch } from "./execute"
import { FIBONACCI_SEARCH_LEARNING_METADATA } from "./learning"
import {
  FIBONACCI_SEARCH_CLASSIC_TARGET,
  FIBONACCI_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  FIBONACCI_SEARCH_INPUT_LIMITS,
  FIBONACCI_SEARCH_MODES,
  fibonacciSearchInputSchema,
  normalizeFibonacciSearchMode,
  type FibonacciSearchInput,
} from "./schema"
import { FIBONACCI_SEARCH_SOURCE_CODE } from "./source-code"

export const fibonacciSearchAlgorithm: AlgorithmDefinition<
  FibonacciSearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "fibonacci-search",
  version: 1,
  name: "Fibonacci Search",
  category: "searching",
  description:
    "Fibonacci-partitioning search over sorted arrays using constant-space Fibonacci triple reductions and dynamic offset tracking.",
  difficulty: "intermediate",
  inputSchema: fibonacciSearchInputSchema,
  defaultInput: {
    values: [...FIBONACCI_SEARCH_CLASSIC_VALUES],
    target: FIBONACCI_SEARCH_CLASSIC_TARGET,
    mode: "any-match",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Sorted array elements",
      description:
        "Comma-separated non-decreasing integers within [-999999, 999999] (up to 128 elements).",
      minLength: FIBONACCI_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: FIBONACCI_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: FIBONACCI_SEARCH_INPUT_LIMITS.minValue,
      maxValue: FIBONACCI_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description:
        "Integer value to search inside the Fibonacci-partitioned array.",
      min: FIBONACCI_SEARCH_INPUT_LIMITS.minValue,
      max: FIBONACCI_SEARCH_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "ascending",
    "target-at-endpoint",
    "target-between-bounds",
    "duplicate-heavy",
    "all-equal",
    "target-beginning",
    "target-near-beginning",
    "target-middle",
    "target-end",
    "target-below-min",
    "target-above-max",
    "target-absent-between",
    "negative-values",
    "single-element",
    "empty-array",
    "already-sorted",
    "sorted-random",
  ],
  rendererId: "fibonacci-search-pipeline",
  supportedRenderers: [
    "fibonacci-search-pipeline",
    "array-cells",
    "array-bars",
  ],
  variants: FIBONACCI_SEARCH_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  defaultVariant: "any-match",
  limits: {
    minArrayLength: FIBONACCI_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: FIBONACCI_SEARCH_INPUT_LIMITS.maxArrayLength,
    maxTraceEvents: 8_000,
    generationTimeoutMs: 4_000,
  },
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: false,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  metricKeys: [
    "fibonacciAdditions",
    "reads",
    "comparisons",
    "windowReductions",
    "offsetUpdates",
    "mainLoopProbes",
    "finalCandidateProbes",
    "probeClamps",
    "uniqueInspectedIndices",
  ],
  sourceCode: [...FIBONACCI_SEARCH_SOURCE_CODE],
  complexity: FIBONACCI_SEARCH_COMPLEXITY,
  learning: FIBONACCI_SEARCH_LEARNING_METADATA,
  createInitialState(input, _seed, variant) {
    const mode = normalizeFibonacciSearchMode(variant ?? input.mode)
    const state = createInitialArrayState(
      input.values,
      `Ready to run Fibonacci Search (${mode}) for target ${input.target}.`,
      mode,
    )
    state.fibonacciSearchState = createInitialFibonacciSearchState({
      target: input.target,
      mode,
      arrayLength: input.values.length,
    })
    return state
  },
  execute: executeFibonacciSearch,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}
