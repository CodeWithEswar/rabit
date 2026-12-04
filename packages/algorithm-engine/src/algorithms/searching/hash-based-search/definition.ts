import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialHashSearchState } from "../../../structures/search/hash-search-reducer"
import { HASH_SEARCH_COMPLEXITY } from "./complexity"
import { executeHashSearch } from "./execute"
import { HASH_SEARCH_LEARNING_METADATA } from "./learning"
import {
  HASH_SEARCH_CLASSIC_TARGET,
  HASH_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  HASH_SEARCH_INPUT_LIMITS,
  HASH_SEARCH_STRATEGIES,
  hashSearchInputSchema,
  normalizeHashSearchStrategy,
  resolveHashTableCapacity,
  type HashSearchInput,
} from "./schema"
import { HASH_SEARCH_SOURCE_CODE } from "./source-code"

export const hashBasedSearchAlgorithm: AlgorithmDefinition<
  HashSearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "hash-based-search",
  version: 1,
  name: "Hash-based Search",
  category: "searching",
  description:
    "Key-value bucket mapping via modulo hash function, separating hash table construction from O(1 + α) expected exact-match lookup and collision resolution.",
  difficulty: "intermediate",
  inputSchema: hashSearchInputSchema,
  defaultInput: {
    values: [...HASH_SEARCH_CLASSIC_VALUES],
    target: HASH_SEARCH_CLASSIC_TARGET,
    mode: "separate-chaining",
    capacity: 7,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Collection keys (unsorted allowed)",
      description:
        "Comma-separated integer keys within [-999999, 999999] (up to 128 elements; no sorting required).",
      minLength: HASH_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: HASH_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: HASH_SEARCH_INPUT_LIMITS.minValue,
      maxValue: HASH_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target key",
      description: "Exact integer key to locate via hash function h(k) mod m.",
      min: HASH_SEARCH_INPUT_LIMITS.minValue,
      max: HASH_SEARCH_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "classic-hash",
    "collision-cluster",
    "high-load-factor",
    "duplicate-keys",
    "negative-values",
    "target-absent",
    "all-equal",
    "single-element",
    "empty-array",
    "random",
  ],
  rendererId: "hash-search-pipeline",
  supportedRenderers: ["hash-search-pipeline", "array-cells", "memory"],
  variants: HASH_SEARCH_STRATEGIES.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
  })),
  defaultVariant: "separate-chaining",
  limits: {
    minArrayLength: HASH_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: HASH_SEARCH_INPUT_LIMITS.maxArrayLength,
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
    "hashEvaluations",
    "tableInsertions",
    "bucketInspections",
    "collisionProbes",
    "reads",
    "comparisons",
    "equalityComparisons",
    "tableCapacity",
    "auxiliaryStorageUnits",
  ],
  sourceCode: [...HASH_SEARCH_SOURCE_CODE],
  complexity: HASH_SEARCH_COMPLEXITY,
  learning: HASH_SEARCH_LEARNING_METADATA,
  createInitialState(input, _seed, variant) {
    const strategy = normalizeHashSearchStrategy(variant ?? input.mode)
    const capacity = resolveHashTableCapacity(
      input.values.length,
      strategy,
      input.capacity,
    )
    const state = createInitialArrayState(
      input.values,
      `Ready to run Hash-based Search (${strategy}, m=${capacity}) for key ${input.target}.`,
      strategy,
    )
    state.hashSearchState = createInitialHashSearchState({
      target: input.target,
      strategy,
      arrayLength: input.values.length,
      capacity,
    })
    return state
  },
  execute: executeHashSearch,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}
