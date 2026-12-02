import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialTernarySearchState } from "../../../structures/search/ternary-search-reducer"
import { TERNARY_SEARCH_COMPLEXITY } from "./complexity"
import { executeTernarySearch } from "./execute"
import { TERNARY_SEARCH_LEARNING_METADATA } from "./learning"
import {
  TERNARY_SEARCH_CLASSIC_TARGET,
  TERNARY_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  TERNARY_SEARCH_INPUT_LIMITS,
  TERNARY_SEARCH_MODES,
  ternarySearchInputSchema,
  normalizeTernarySearchMode,
  type TernarySearchInput,
} from "./schema"
import { TERNARY_SEARCH_SOURCE_CODE } from "./source-code"

export const ternarySearchAlgorithm: AlgorithmDefinition<
  TernarySearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "ternary-search",
  version: 1,
  name: "Ternary Search",
  category: "searching",
  description:
    "Exact-value iterative Ternary Search using dual midpoints and three-way interval partitioning over sorted arrays.",
  difficulty: "intermediate",
  inputSchema: ternarySearchInputSchema,
  defaultInput: {
    values: [...TERNARY_SEARCH_CLASSIC_VALUES],
    target: TERNARY_SEARCH_CLASSIC_TARGET,
    mode: "any-match",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Sorted array elements",
      description:
        "Comma-separated non-decreasing integers within [-999999, 999999] (up to 128 elements).",
      minLength: TERNARY_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: TERNARY_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: TERNARY_SEARCH_INPUT_LIMITS.minValue,
      maxValue: TERNARY_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description:
        "Exact integer target to locate via three-way interval partitioning.",
      min: TERNARY_SEARCH_INPUT_LIMITS.minValue,
      max: TERNARY_SEARCH_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "ascending",
    "target-at-bound",
    "target-at-endpoint",
    "target-middle",
    "target-beginning",
    "target-near-beginning",
    "target-end",
    "duplicate-heavy",
    "all-equal",
    "target-below-min",
    "target-above-max",
    "target-absent-between",
    "target-between-bounds",
    "negative-values",
    "single-element",
    "empty-array",
    "already-sorted",
    "sorted-random",
  ],
  rendererId: "ternary-search-pipeline",
  supportedRenderers: ["ternary-search-pipeline", "array-cells", "array-bars"],
  variants: TERNARY_SEARCH_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  defaultVariant: "any-match",
  limits: {
    minArrayLength: TERNARY_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: TERNARY_SEARCH_INPUT_LIMITS.maxArrayLength,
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
    "iterations",
    "midpointCalculations",
    "reads",
    "equalityComparisons",
    "orderingComparisons",
    "comparisons",
    "leftPartitions",
    "middlePartitions",
    "rightPartitions",
    "boundaryUpdates",
    "eliminatedElements",
    "uniqueInspectedIndices",
    "provisionalMatches",
  ],
  sourceCode: [...TERNARY_SEARCH_SOURCE_CODE],
  complexity: TERNARY_SEARCH_COMPLEXITY,
  learning: TERNARY_SEARCH_LEARNING_METADATA,
  createInitialState(input, _seed, variant) {
    const mode = normalizeTernarySearchMode(variant ?? input.mode)
    const state = createInitialArrayState(
      input.values,
      `Ready to run Ternary Search (${mode}) for target ${input.target}.`,
      mode,
    )
    state.ternarySearchState = createInitialTernarySearchState({
      target: input.target,
      mode,
      arrayLength: input.values.length,
    })
    return state
  },
  execute: executeTernarySearch,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}
