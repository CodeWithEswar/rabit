import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialArrayTraversalState } from "../../../structures/arrays/array-traversal-reducer"
import { ARRAY_TRAVERSAL_COMPLEXITY } from "./complexity"
import { executeArrayTraversal } from "./execute"
import { ARRAY_TRAVERSAL_LEARNING_METADATA } from "./learning"
import { ARRAY_TRAVERSAL_CLASSIC_VALUES } from "./presets"
import {
  ARRAY_TRAVERSAL_INPUT_LIMITS,
  TRAVERSAL_OPERATIONS,
  arrayTraversalInputSchema,
  normalizeTraversalDirection,
  normalizeTraversalOperation,
  type ArrayTraversalInput,
} from "./schema"
import {
  ARRAY_TRAVERSAL_SOURCE_CODE,
  getArrayTraversalSourceCode,
} from "./source-code"

export const arrayTraversalAlgorithm: AlgorithmDefinition<
  ArrayTraversalInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "array-traversal",
  version: 1,
  name: "Array Traversal",
  category: "arrays",
  description:
    "Sequential and strided read-only array traversal supporting forward and reverse directions, running accumulators, and simulated contiguous memory inspection.",
  difficulty: "beginner",
  inputSchema: arrayTraversalInputSchema,
  defaultInput: {
    values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
    direction: "forward",
    stride: 1,
    operation: "sum",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array elements",
      description:
        "Comma-separated signed integers in [-999999, 999999] (up to 128 elements; empty array [] allowed).",
      minLength: ARRAY_TRAVERSAL_INPUT_LIMITS.minArrayLength,
      maxLength: ARRAY_TRAVERSAL_INPUT_LIMITS.maxArrayLength,
      minValue: ARRAY_TRAVERSAL_INPUT_LIMITS.minValue,
      maxValue: ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "stride",
      label: "Stride",
      description: "Positive integer index increment s >= 1 (1..128).",
      min: ARRAY_TRAVERSAL_INPUT_LIMITS.minStride,
      max: ARRAY_TRAVERSAL_INPUT_LIMITS.maxStride,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Target value counted when operation is count-matching.",
      min: ARRAY_TRAVERSAL_INPUT_LIMITS.minValue,
      max: ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "traversal-basic",
    "ascending",
    "descending",
    "negative-values",
    "mixed",
    "duplicates-array",
    "all-equal",
    "single-element",
    "empty-array",
    "random",
  ],
  rendererId: "array-cells",
  supportedRenderers: ["array-cells", "array-memory", "array-bars"],
  variants: TRAVERSAL_OPERATIONS.map((op) => ({
    id: op.id,
    label: op.label,
    description: op.description,
  })),
  defaultVariant: "sum",
  limits: {
    minArrayLength: ARRAY_TRAVERSAL_INPUT_LIMITS.minArrayLength,
    maxArrayLength: ARRAY_TRAVERSAL_INPUT_LIMITS.maxArrayLength,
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
    "reads",
    "visitedElements",
    "writes",
    "comparisons",
    "accumulatorAdditions",
    "countIncrements",
    "accumulatorAssignments",
    "pointerAdvances",
    "finalDivisions",
  ],
  sourceCode: [...ARRAY_TRAVERSAL_SOURCE_CODE],
  complexity: ARRAY_TRAVERSAL_COMPLEXITY,
  learning: ARRAY_TRAVERSAL_LEARNING_METADATA,
  createInitialState(input, _seed, variant) {
    const direction = normalizeTraversalDirection(input.direction)
    const operation = normalizeTraversalOperation(variant ?? input.operation)
    const stride = Math.max(1, Math.trunc(input.stride ?? 1))
    const state = createInitialArrayState(
      input.values,
      `Ready to traverse ${input.values.length} element(s) (${direction}, stride ${stride}, operation ${operation}).`,
      operation,
    )
    state.arrayTraversalState = createInitialArrayTraversalState(
      input.values,
      direction,
      stride,
      operation,
      input.target,
    )
    return state
  },
  execute: executeArrayTraversal,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}

export { getArrayTraversalSourceCode }
