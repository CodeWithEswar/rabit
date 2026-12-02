import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialSearchState } from "../../../structures/search/search-reducer"
import { LINEAR_SEARCH_COMPLEXITY } from "./complexity"
import { executeLinearSearch } from "./execute"
import { LINEAR_SEARCH_LEARNING_METADATA } from "./learning"
import {
  LINEAR_SEARCH_CLASSIC_TARGET,
  LINEAR_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  LINEAR_SEARCH_INPUT_LIMITS,
  linearSearchInputSchema,
  type LinearSearchInput,
} from "./schema"
import { LINEAR_SEARCH_MODES, normalizeLinearSearchMode } from "./search-modes"
import { getLinearSearchSourceCode } from "./source-code"

export const linearSearchAlgorithm: AlgorithmDefinition<
  LinearSearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "linear-search",
  version: 1,
  name: "Linear Search",
  category: "searching",
  description:
    "Sequential left-to-right element traversal locating the first, last, or all occurrences of a target value without sorting.",
  difficulty: "beginner",
  inputSchema: linearSearchInputSchema,
  defaultInput: {
    values: [...LINEAR_SEARCH_CLASSIC_VALUES],
    target: LINEAR_SEARCH_CLASSIC_TARGET,
    mode: "first",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array elements",
      description:
        "Comma-separated integers within [-999999, 999999] (supports empty arrays, duplicates, negatives, sorted, and unsorted up to 128 items).",
      minLength: LINEAR_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: LINEAR_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: LINEAR_SEARCH_INPUT_LIMITS.minValue,
      maxValue: LINEAR_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Signed integer search key within [-999999, 999999].",
      min: LINEAR_SEARCH_INPUT_LIMITS.minValue,
      max: LINEAR_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "mode",
      label: "Search mode",
      description: "Select first, last, or all occurrence matching semantics.",
      options: LINEAR_SEARCH_MODES.map((m) => ({
        value: m.id,
        label: m.label,
      })),
    },
  ],
  supportedPresets: [
    "classic-unsorted",
    "target-beginning",
    "target-middle",
    "target-end",
    "target-absent",
    "multiple-occurrences",
    "negative-values",
    "all-equal",
    "already-sorted",
    "reverse-sorted",
    "empty-array",
    "single-element",
    "random",
  ],
  rendererId: "linear-search-pipeline",
  supportedRenderers: [
    "linear-search-pipeline",
    "array-cells",
    "array-bars",
    "memory",
  ],
  metricKeys: [
    "comparisons",
    "visitedElements",
    "matchesFound",
    "reads",
    "rejectedElements",
    "resultWrites",
    "earlyExit",
  ],
  defaultVariant: "first",
  variants: LINEAR_SEARCH_MODES.map((mode) => ({
    id: mode.id,
    label: mode.label,
    description: mode.description,
  })),
  limits: {
    minArrayLength: LINEAR_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: LINEAR_SEARCH_INPUT_LIMITS.maxArrayLength,
  },
  createInitialState(input, _seed, variant) {
    const mode = normalizeLinearSearchMode(variant ?? input.mode)
    const target = input.target ?? LINEAR_SEARCH_INPUT_LIMITS.defaultTarget
    const state = createInitialArrayState(
      input.values,
      `Ready for ${mode}-occurrence Linear Search (target = ${target}).`,
      mode,
    )
    state.searchState = createInitialSearchState(target, mode, variant ?? mode)
    state.variables = {
      target: {
        name: "target",
        value: target,
        valueType: "number",
        scope: "search",
      },
      mode: {
        name: "mode",
        value: mode,
        valueType: "string",
        scope: "search",
      },
    }
    return state
  },
  execute: executeLinearSearch,
  reduce: applyUniversalEvent,
  complexity: LINEAR_SEARCH_COMPLEXITY,
  sourceCode: getLinearSearchSourceCode("first"),
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: false,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: false,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  learning: LINEAR_SEARCH_LEARNING_METADATA,
}
