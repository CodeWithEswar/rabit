import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialJumpSearchState } from "../../../structures/search/jump-search-reducer"
import { JUMP_SEARCH_COMPLEXITY } from "./complexity"
import { executeJumpSearch } from "./execute"
import { computeAutomaticJumpSize, normalizeJumpStrategy } from "./jump-size"
import { JUMP_SEARCH_LEARNING_METADATA } from "./learning"
import {
  JUMP_SEARCH_CLASSIC_TARGET,
  JUMP_SEARCH_CLASSIC_VALUES,
} from "./presets"
import {
  JUMP_SEARCH_INPUT_LIMITS,
  jumpSearchInputSchema,
  type JumpSearchInput,
} from "./schema"
import { JUMP_SEARCH_SOURCE_CODE } from "./source-code"

export const jumpSearchAlgorithm: AlgorithmDefinition<
  JumpSearchInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "jump-search",
  version: 1,
  name: "Jump Search",
  category: "searching",
  description:
    "Block-based search over sorted random-access arrays that hops across fixed-width endpoints before scanning a single candidate block sequentially.",
  difficulty: "beginner",
  inputSchema: jumpSearchInputSchema,
  defaultInput: {
    values: [...JUMP_SEARCH_CLASSIC_VALUES],
    target: JUMP_SEARCH_CLASSIC_TARGET,
    strategy: "automatic",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Sorted array elements",
      description:
        "Comma-separated non-decreasing integers within [-999999, 999999] (supports empty arrays, duplicates, negatives, up to 128 elements).",
      minLength: JUMP_SEARCH_INPUT_LIMITS.minArrayLength,
      maxLength: JUMP_SEARCH_INPUT_LIMITS.maxArrayLength,
      minValue: JUMP_SEARCH_INPUT_LIMITS.minValue,
      maxValue: JUMP_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Integer query value to locate inside the sorted array.",
      min: JUMP_SEARCH_INPUT_LIMITS.minValue,
      max: JUMP_SEARCH_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "customJumpSize",
      label: "Custom jump size",
      description:
        "Optional positive integer step size (1..n) when strategy is custom.",
      min: 1,
      max: JUMP_SEARCH_INPUT_LIMITS.maxArrayLength,
    },
  ],
  supportedPresets: [
    "classic-jump",
    "target-beginning",
    "target-middle",
    "target-end",
    "target-at-endpoint",
    "target-absent-between",
    "target-below-min",
    "target-above-max",
    "multiple-occurrences",
    "duplicates-across-blocks",
    "all-equal",
    "negative-values",
    "partial-final-block",
    "empty-array",
    "single-element",
    "sorted-random",
  ],
  rendererId: "jump-search-pipeline",
  supportedRenderers: [
    "jump-search-pipeline",
    "array-cells",
    "array-bars",
  ],
  variants: [
    {
      id: "automatic",
      label: "Automatic (floor √n)",
      description:
        "Computes jump size floor(sqrt(n)) automatically to balance block jumps and local scans.",
    },
    {
      id: "custom",
      label: "Custom jump size",
      description:
        "Uses a validated integer block width m in [1, n] to explore trade-offs.",
    },
  ],
  defaultVariant: "automatic",
  limits: {
    minArrayLength: JUMP_SEARCH_INPUT_LIMITS.minArrayLength,
    maxArrayLength: JUMP_SEARCH_INPUT_LIMITS.maxArrayLength,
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
    "endpointProbes",
    "scanProbes",
    "probes",
    "reads",
    "comparisons",
    "equalityComparisons",
    "orderingComparisons",
    "blockAdvances",
    "eliminatedBlocks",
    "eliminatedElements",
    "scanAdvances",
    "jumpSize",
  ],
  createInitialState(input, seed, variant) {
    void seed
    const strategy =
      variant && variant !== "automatic"
        ? normalizeJumpStrategy(variant)
        : normalizeJumpStrategy(input.strategy ?? variant)
    const step =
      strategy === "custom" && input.customJumpSize !== undefined
        ? input.customJumpSize
        : computeAutomaticJumpSize(input.values.length)
    const state = createInitialArrayState(
      input.values,
      `Ready to run Jump Search (${strategy}) for target ${input.target}.`,
      strategy,
    )
    state.jumpSearchState = createInitialJumpSearchState(
      input.target,
      strategy,
      step,
      strategy === "custom" ? (input.customJumpSize ?? null) : null,
      input.values.length,
    )
    return state
  },
  execute: executeJumpSearch,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
  complexity: JUMP_SEARCH_COMPLEXITY,
  sourceCode: JUMP_SEARCH_SOURCE_CODE,
  learning: JUMP_SEARCH_LEARNING_METADATA,
}
