import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialExponentialSearchState } from "../../../structures/search/exponential-search-reducer"
import { EXPONENTIAL_SEARCH_COMPLEXITY } from "./complexity"
import { executeExponentialSearch } from "./execute"
import { EXPONENTIAL_SEARCH_LEARNING_METADATA } from "./learning"
import {
  EXPONENTIAL_SEARCH_CLASSIC_TARGET,
  EXPONENTIAL_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  EXPONENTIAL_SEARCH_INPUT_LIMITS,
  EXPONENTIAL_SEARCH_MODES,
  exponentialSearchInputSchema,
  normalizeExponentialSearchMode,
  type ExponentialSearchInput,
} from "./schema"
import { EXPONENTIAL_SEARCH_SOURCE_CODE } from "./source-code"

export const exponentialSearchAlgorithm: AlgorithmDefinition<
  ExponentialSearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "exponential-search",
  version: 1,
  name: "Exponential Search",
  category: "searching",
  description:
    "Two-stage searching over sorted arrays combining doubling exponential range discovery (1 -> 2 -> 4 -> 8 -> ...) with bounded Binary Search.",
  difficulty: "intermediate",
  inputSchema: exponentialSearchInputSchema,
  defaultInput: {
    values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
    target: EXPONENTIAL_SEARCH_CLASSIC_TARGET,
    mode: "any-match",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Sorted array elements",
      description:
        "Comma-separated non-decreasing integers within [-999999, 999999] (up to 128 elements).",
      minLength: EXPONENTIAL_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: EXPONENTIAL_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: EXPONENTIAL_SEARCH_INPUT_LIMITS.minValue,
      maxValue: EXPONENTIAL_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Integer value to locate inside the discovered interval.",
      min: EXPONENTIAL_SEARCH_INPUT_LIMITS.minValue,
      max: EXPONENTIAL_SEARCH_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "ascending",
    "target-beginning",
    "target-near-beginning",
    "target-at-bound",
    "target-between-bounds",
    "target-middle",
    "target-end",
    "duplicate-heavy",
    "target-below-min",
    "target-above-max",
    "target-absent-between",
    "all-equal",
    "negative-values",
    "single-element",
    "empty-array",
    "sorted-random",
  ],
  rendererId: "exponential-search-pipeline",
  supportedRenderers: [
    "exponential-search-pipeline",
    "array-cells",
    "array-bars",
  ],
  variants: EXPONENTIAL_SEARCH_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  defaultVariant: "any-match",
  limits: {
    minArrayLength: EXPONENTIAL_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: EXPONENTIAL_SEARCH_INPUT_LIMITS.maxArrayLength,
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
    "initialProbes",
    "expansionProbes",
    "binaryProbes",
    "reads",
    "initialComparisons",
    "expansionComparisons",
    "binaryComparisons",
    "comparisons",
    "boundDoublings",
    "candidateRangeSize",
    "binaryIterations",
    "boundaryUpdates",
    "uniqueInspectedIndices",
    "eliminatedElements",
  ],
  createInitialState(input, seed, variant) {
    void seed
    const mode = normalizeExponentialSearchMode(variant ?? input.mode)
    const state = createInitialArrayState(
      input.values,
      `Ready to run Exponential Search (${mode}) for target ${input.target}.`,
      mode,
    )
    state.exponentialSearchState = createInitialExponentialSearchState(
      input.target,
      mode,
      input.values.length,
    )
    return state
  },
  execute: executeExponentialSearch,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
  complexity: EXPONENTIAL_SEARCH_COMPLEXITY,
  sourceCode: EXPONENTIAL_SEARCH_SOURCE_CODE,
  learning: EXPONENTIAL_SEARCH_LEARNING_METADATA,
}
