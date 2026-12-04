import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialArrayReversalState } from "../../../structures/arrays/array-reversal-reducer"
import { slotsToNullableItems } from "../../../structures/arrays/array-storage"
import { resolveReversalRangeBounds } from "../../../structures/arrays/reverse-range"
import { ARRAY_REVERSAL_COMPLEXITY } from "./complexity"
import { executeArrayReversal } from "./execute"
import { ARRAY_REVERSAL_LEARNING_METADATA } from "./learning"
import {
  ARRAY_REVERSAL_CLASSIC_CAPACITY,
  ARRAY_REVERSAL_CLASSIC_VALUES,
} from "./presets"
import {
  ARRAY_REVERSAL_INPUT_LIMITS,
  REVERSAL_STRATEGY_OPTIONS,
  arrayReversalInputSchema,
  normalizeReversalStrategy,
  type ArrayReversalInput,
} from "./schema"
import { ARRAY_REVERSAL_SOURCE_CODE } from "./source-code"

export const arrayReversalAlgorithm: AlgorithmDefinition<
  ArrayReversalInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "array-reversal",
  version: 1,
  name: "Array Reversal",
  category: "arrays",
  description:
    "Bidirectional two-pointer in-place array reversal, partial-range reversal, recursive stack-based reversal, and out-of-place immutable copying.",
  difficulty: "beginner",
  inputSchema: arrayReversalInputSchema,
  defaultInput: {
    values: [...ARRAY_REVERSAL_CLASSIC_VALUES],
    capacity: ARRAY_REVERSAL_CLASSIC_CAPACITY,
    strategy: "iterative",
    rangeMode: { kind: "full" },
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array values",
      minLength: ARRAY_REVERSAL_INPUT_LIMITS.minArrayLength,
      maxLength: ARRAY_REVERSAL_INPUT_LIMITS.maxArrayLength,
      minValue: ARRAY_REVERSAL_INPUT_LIMITS.minValue,
      maxValue: ARRAY_REVERSAL_INPUT_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "strategy",
      label: "Strategy",
      description:
        "Choose O(1)-space iterative two pointers, recursive stack reversal, or out-of-place buffer copy.",
      options: REVERSAL_STRATEGY_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "integer",
      key: "capacity",
      label: "Capacity",
      min: 0,
      max: ARRAY_REVERSAL_INPUT_LIMITS.maxCapacity,
    },
  ],
  supportedPresets: [
    "reversal-even",
    "reversal-odd",
    "reversal-partial",
    "reversal-palindrome",
    "reversal-all-equal",
    "single-element",
    "empty-array",
    "random",
  ],
  defaultVariant: "iterative",
  variants: REVERSAL_STRATEGY_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: ARRAY_REVERSAL_INPUT_LIMITS.minArrayLength,
    maxArrayLength: ARRAY_REVERSAL_INPUT_LIMITS.maxArrayLength,
    maxGraphNodes: 0,
    maxGraphEdges: 0,
    maxMatrixRows: 0,
    maxMatrixCols: 0,
    maxTraceEvents: 8000,
    maxTraceMemoryBytes: 8 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "array-memory",
  supportedRenderers: ["array-memory", "array-cells", "array-bars"],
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
    "swaps",
    "reads",
    "writes",
    "auxiliaryWrites",
    "tempAssignments",
    "conditionEvaluations",
    "pointerUpdates",
    "finalizedElements",
    "recursiveCalls",
    "maxRecursionDepth",
    "recursiveReturns",
    "outputCopies",
    "peakStorageSlots",
  ],
  createInitialState(input, _seed, variant) {
    const parsed = arrayReversalInputSchema.safeParse(input)
    const fallback = this.defaultInput
    const values = parsed.success ? parsed.data.values : fallback.values
    const n = values.length
    const capacity = parsed.success
      ? (parsed.data.capacity ??
        Math.max(n, ARRAY_REVERSAL_INPUT_LIMITS.defaultCapacity))
      : Math.max(n, ARRAY_REVERSAL_CLASSIC_CAPACITY)
    const explicitVariant =
      variant && variant !== "default" && variant !== "iterative"
        ? normalizeReversalStrategy(variant)
        : undefined
    const strategy =
      explicitVariant ??
      normalizeReversalStrategy(
        parsed.success ? parsed.data.strategy : variant ?? fallback.strategy,
      )
    const rangeMode =
      n === 0
        ? { kind: "full" as const }
        : parsed.success
          ? parsed.data.rangeMode
          : fallback.rangeMode
    const { start, end } = resolveReversalRangeBounds(n, rangeMode)

    const base = createInitialArrayState(
      values,
      `Initialized array reversal (${strategy}, ${rangeMode.kind === "full" ? `full [0..${n - 1}]` : `partial [${start}..${end}]`}).`,
      strategy,
    )
    const revState = createInitialArrayReversalState({
      values,
      capacity,
      strategy,
      rangeMode,
    })
    base.arrayReversalState = revState
    base.slots = slotsToNullableItems(revState.storage)
    base.variables = {
      length: {
        name: "length",
        value: n,
        valueType: "number",
        scope: "array",
        changedAtStep: -1,
      },
      capacity: {
        name: "capacity",
        value: capacity,
        valueType: "number",
        scope: "array",
        changedAtStep: -1,
      },
      strategy: {
        name: "strategy",
        value: strategy,
        valueType: "string",
        scope: "array",
        changedAtStep: -1,
      },
      range: {
        name: "range",
        value: n === 0 ? "[]" : `[${start}..${end}]`,
        valueType: "string",
        scope: "array",
        changedAtStep: -1,
      },
    }
    return base
  },
  execute(input, context, variant) {
    return executeArrayReversal(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: ARRAY_REVERSAL_COMPLEXITY,
  sourceCode: ARRAY_REVERSAL_SOURCE_CODE,
  learning: ARRAY_REVERSAL_LEARNING_METADATA,
}

export { REVERSAL_STRATEGY_OPTIONS }
