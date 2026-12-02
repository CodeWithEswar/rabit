import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialInterpolationSearchState } from "../../../structures/search/interpolation-search-reducer"
import { INTERPOLATION_SEARCH_COMPLEXITY } from "./complexity"
import { executeInterpolationSearch } from "./execute"
import { INTERPOLATION_SEARCH_LEARNING_METADATA } from "./learning"
import {
  INTERPOLATION_SEARCH_CLASSIC_TARGET,
  INTERPOLATION_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  INTERPOLATION_SEARCH_INPUT_LIMITS,
  INTERPOLATION_SEARCH_MODES,
  interpolationSearchInputSchema,
  normalizeInterpolationSearchMode,
  type InterpolationSearchInput,
} from "./schema"
import { INTERPOLATION_SEARCH_SOURCE_CODE } from "./source-code"

export const interpolationSearchAlgorithm: AlgorithmDefinition<
  InterpolationSearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "interpolation-search",
  version: 1,
  name: "Interpolation Search",
  category: "searching",
  description:
    "Distribution-aware search over sorted numeric arrays that estimates probe indices via linear value interpolation between active boundaries.",
  difficulty: "intermediate",
  inputSchema: interpolationSearchInputSchema,
  defaultInput: {
    values: [...INTERPOLATION_SEARCH_CLASSIC_VALUES],
    target: INTERPOLATION_SEARCH_CLASSIC_TARGET,
    mode: "any-match",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Sorted numeric array elements",
      description:
        "Comma-separated non-decreasing safe integers within [-999999, 999999] (supports empty arrays, negatives, duplicates, up to 128 elements).",
      minLength: INTERPOLATION_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: INTERPOLATION_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: INTERPOLATION_SEARCH_INPUT_LIMITS.minValue,
      maxValue: INTERPOLATION_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Integer query value to estimate and locate.",
      min: INTERPOLATION_SEARCH_INPUT_LIMITS.minValue,
      max: INTERPOLATION_SEARCH_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "uniform-arithmetic",
    "seeded-uniform",
    "skewed-tail",
    "quadratic-growth",
    "exponential-growth",
    "clustered-values",
    "large-gaps",
    "duplicate-heavy",
    "all-equal",
    "negative-values",
    "target-below-min",
    "target-above-max",
    "target-absent-between",
    "single-element",
    "empty-array",
  ],
  rendererId: "interpolation-search-pipeline",
  supportedRenderers: [
    "interpolation-search-pipeline",
    "array-cells",
    "array-bars",
  ],
  variants: INTERPOLATION_SEARCH_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  defaultVariant: "any-match",
  limits: {
    minArrayLength: INTERPOLATION_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: INTERPOLATION_SEARCH_INPUT_LIMITS.maxArrayLength,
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
    "boundaryReads",
    "probes",
    "reads",
    "targetRangeComparisons",
    "boundaryEqualityComparisons",
    "probeEqualityComparisons",
    "probeOrderingComparisons",
    "comparisons",
    "positionCalculations",
    "divisionOperations",
    "boundaryUpdates",
    "eliminatedElements",
    "provisionalMatches",
  ],
  createInitialState(input, seed, variant) {
    void seed
    const mode = normalizeInterpolationSearchMode(variant ?? input.mode)
    const state = createInitialArrayState(
      input.values,
      `Ready to run Interpolation Search (${mode}) for target ${input.target}.`,
      mode,
    )
    state.interpolationSearchState = createInitialInterpolationSearchState(
      input.target,
      mode,
      input.values.length,
    )
    return state
  },
  execute: executeInterpolationSearch,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
  complexity: INTERPOLATION_SEARCH_COMPLEXITY,
  sourceCode: INTERPOLATION_SEARCH_SOURCE_CODE,
  learning: INTERPOLATION_SEARCH_LEARNING_METADATA,
}
