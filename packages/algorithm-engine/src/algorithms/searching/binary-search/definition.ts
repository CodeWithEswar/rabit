import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialBinarySearchState } from "../../../structures/search/binary-search-reducer"
import { BINARY_SEARCH_COMPLEXITY } from "./complexity"
import { executeBinarySearch } from "./execute"
import { BINARY_SEARCH_LEARNING_METADATA } from "./learning"
import {
  BINARY_SEARCH_CLASSIC_TARGET,
  BINARY_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  BINARY_SEARCH_INPUT_LIMITS,
  binarySearchInputSchema,
  type BinarySearchInput,
} from "./schema"
import {
  BINARY_SEARCH_MODES,
  normalizeBinarySearchImplementation,
  normalizeBinarySearchMode,
} from "./search-modes"
import { getBinarySearchSourceCode } from "./source-code"

export const binarySearchAlgorithm: AlgorithmDefinition<
  BinarySearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "binary-search",
  version: 1,
  name: "Binary Search",
  category: "searching",
  description:
    "Divide-and-conquer range-halving search across sorted random-access arrays supporting standard, duplicate-boundary, lower/upper insertion bounds, and single-branch recursive execution.",
  difficulty: "beginner",
  inputSchema: binarySearchInputSchema,
  defaultInput: {
    values: [...BINARY_SEARCH_CLASSIC_VALUES],
    target: BINARY_SEARCH_CLASSIC_TARGET,
    mode: "standard",
    implementation: "iterative",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Sorted array elements",
      description:
        "Comma-separated non-decreasing integers within [-999999, 999999] (supports empty arrays, duplicates, negatives, up to 128 elements).",
      minLength: BINARY_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: BINARY_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: BINARY_SEARCH_INPUT_LIMITS.minValue,
      maxValue: BINARY_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Integer query value to locate or bound inside the sorted array.",
      min: BINARY_SEARCH_INPUT_LIMITS.minValue,
      max: BINARY_SEARCH_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "classic-sorted",
    "target-beginning",
    "target-middle",
    "target-end",
    "target-absent-between",
    "target-below-min",
    "target-above-max",
    "multiple-occurrences",
    "all-equal",
    "negative-values",
    "empty-array",
    "single-element",
    "sorted-random",
  ],
  rendererId: "binary-search-pipeline",
  supportedRenderers: [
    "binary-search-pipeline",
    "array-cells",
    "array-bars",
    "call-stack",
  ],
  variants: BINARY_SEARCH_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  defaultVariant: "standard",
  limits: {
    minArrayLength: BINARY_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: BINARY_SEARCH_INPUT_LIMITS.maxArrayLength,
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
    supportsCallStack: true,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  metricKeys: [
    "probes",
    "comparisons",
    "equalityComparisons",
    "orderingComparisons",
    "boundaryUpdates",
    "eliminatedElements",
  ],
  complexity: BINARY_SEARCH_COMPLEXITY,
  sourceCode: getBinarySearchSourceCode("standard", "iterative"),
  learning: BINARY_SEARCH_LEARNING_METADATA,
  createInitialState(input, seed = 1337, variant) {
    void seed
    const mode = normalizeBinarySearchMode(
      variant && variant !== "standard"
        ? variant
        : (input.mode ?? variant),
    )
    const implementation = normalizeBinarySearchImplementation(
      input.implementation ??
        (variant === "standard-recursive" ? "recursive" : undefined),
    )
    const target = input.target ?? BINARY_SEARCH_CLASSIC_TARGET
    const base = createInitialArrayState(
      input.values,
      `Ready to run ${implementation} ${mode} Binary Search for target ${target}.`,
      mode,
    )
    base.binarySearchState = createInitialBinarySearchState(
      input.values.length,
      target,
      mode,
      implementation,
      mode,
    )
    base.variables.target = {
      name: "target",
      value: target,
      valueType: "number",
      scope: "search",
      changedAtStep: -1,
    }
    base.variables.mode = {
      name: "mode",
      value: mode,
      valueType: "string",
      scope: "search",
      changedAtStep: -1,
    }
    base.variables.implementation = {
      name: "implementation",
      value: implementation,
      valueType: "string",
      scope: "search",
      changedAtStep: -1,
    }
    return base
  },
  execute(input, context, variant) {
    return executeBinarySearch(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
}
