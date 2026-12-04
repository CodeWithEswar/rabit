import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialArrayRotationState } from "../../../structures/arrays/array-rotation-reducer"
import { slotsToNullableItems } from "../../../structures/arrays/array-storage"
import { ARRAY_ROTATION_COMPLEXITY } from "./complexity"
import { executeArrayRotation } from "./execute"
import { ARRAY_ROTATION_LEARNING_METADATA } from "./learning"
import { normalizeRotationParameters } from "./normalization"
import {
  ARRAY_ROTATION_CLASSIC_CAPACITY,
  ARRAY_ROTATION_CLASSIC_DISTANCE,
  ARRAY_ROTATION_CLASSIC_VALUES,
} from "./presets"
import {
  ARRAY_ROTATION_INPUT_LIMITS,
  ROTATION_DIRECTION_OPTIONS,
  ROTATION_STRATEGY_OPTIONS,
  arrayRotationInputSchema,
  normalizeRotationDirection,
  normalizeRotationStrategy,
  type ArrayRotationInput,
} from "./schema"
import { ARRAY_ROTATION_SOURCE_CODE } from "./source-code"

export const arrayRotationAlgorithm: AlgorithmDefinition<
  ArrayRotationInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "array-rotation",
  version: 1,
  name: "Array Rotation",
  category: "arrays",
  description:
    "Cyclic left and right array rotation across three-reversal, Euclidean GCD juggling cycles, auxiliary-buffer copying, and repeated shifting with modular normalization.",
  difficulty: "intermediate",
  inputSchema: arrayRotationInputSchema,
  defaultInput: {
    values: [...ARRAY_ROTATION_CLASSIC_VALUES],
    capacity: ARRAY_ROTATION_CLASSIC_CAPACITY,
    distance: ARRAY_ROTATION_CLASSIC_DISTANCE,
    direction: "left",
    strategy: "reversal",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array values",
      minLength: ARRAY_ROTATION_INPUT_LIMITS.minArrayLength,
      maxLength: ARRAY_ROTATION_INPUT_LIMITS.maxArrayLength,
      minValue: ARRAY_ROTATION_INPUT_LIMITS.minValue,
      maxValue: ARRAY_ROTATION_INPUT_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "direction",
      label: "Direction",
      options: ROTATION_DIRECTION_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "integer",
      key: "distance",
      label: "Rotation distance",
      min: ARRAY_ROTATION_INPUT_LIMITS.minDistance,
      max: ARRAY_ROTATION_INPUT_LIMITS.maxDistance,
    },
    {
      kind: "enum",
      key: "strategy",
      label: "Algorithm",
      options: ROTATION_STRATEGY_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "integer",
      key: "capacity",
      label: "Capacity",
      min: 0,
      max: ARRAY_ROTATION_INPUT_LIMITS.maxCapacity,
    },
  ],
  supportedPresets: [
    "rotation-left-3",
    "rotation-right-3",
    "rotation-multiple-cycles",
    "rotation-coprime",
    "rotation-four-cycles",
    "rotation-large-distance",
    "rotation-negative-distance",
    "rotation-duplicates",
    "rotation-all-equal",
    "rotation-noop",
    "single-element",
    "empty-array",
    "random",
  ],
  defaultVariant: "reversal",
  variants: ROTATION_STRATEGY_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: ARRAY_ROTATION_INPUT_LIMITS.minArrayLength,
    maxArrayLength: ARRAY_ROTATION_INPUT_LIMITS.maxArrayLength,
    maxGraphNodes: 0,
    maxGraphEdges: 0,
    maxMatrixRows: 0,
    maxMatrixCols: 0,
    maxTraceEvents: 25000,
    maxTraceMemoryBytes: 12 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "array-circular",
  supportedRenderers: [
    "array-circular",
    "array-memory",
    "array-cells",
    "array-bars",
  ],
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
    "writes",
    "outputWrites",
    "swaps",
    "tempAssignments",
    "shifts",
    "internalMovements",
    "wraparoundWrites",
    "outputCopies",
    "allocationCount",
    "indexMappings",
    "moduloEvaluations",
    "reversalPhases",
    "pointerUpdates",
    "conditionEvaluations",
    "gcdRemainderOperations",
    "completedCycles",
    "cycleNextCalculations",
    "cycleClosureChecks",
    "finalizedElements",
    "peakStorageSlots",
  ],
  createInitialState(input, _seed, variant) {
    const parsed = arrayRotationInputSchema.safeParse(input)
    const fallback = this.defaultInput
    const values = parsed.success ? parsed.data.values : fallback.values
    const n = values.length
    const capacity = parsed.success
      ? (parsed.data.capacity ??
        Math.max(n, ARRAY_ROTATION_INPUT_LIMITS.defaultCapacity))
      : Math.max(n, ARRAY_ROTATION_CLASSIC_CAPACITY)
    const distance = parsed.success ? parsed.data.distance : fallback.distance
    const direction = normalizeRotationDirection(
      parsed.success ? parsed.data.direction : fallback.direction,
    )
    const explicitVariant =
      variant && variant !== "default" && variant !== "reversal"
        ? normalizeRotationStrategy(variant)
        : undefined
    const strategy =
      explicitVariant ??
      normalizeRotationStrategy(
        parsed.success ? parsed.data.strategy : variant ?? fallback.strategy,
      )
    const norm = normalizeRotationParameters({
      length: n,
      distance,
      direction,
    })

    const base = createInitialArrayState(
      values,
      `Initialized array rotation (${direction} ${distance} -> k=${norm.normalizedDistance}, ${strategy}).`,
      strategy,
    )
    const rotState = createInitialArrayRotationState({
      values,
      capacity,
      distance,
      direction,
      strategy,
    })
    base.arrayRotationState = rotState
    base.slots = slotsToNullableItems(rotState.storage)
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
      direction: {
        name: "direction",
        value: direction,
        valueType: "string",
        scope: "array",
        changedAtStep: -1,
      },
      distance: {
        name: "distance",
        value: distance,
        valueType: "number",
        scope: "array",
        changedAtStep: -1,
      },
      k: {
        name: "k",
        value: norm.normalizedDistance,
        valueType: "number",
        scope: "array",
        changedAtStep: -1,
      },
      d: {
        name: "d",
        value: norm.effectiveLeftDistance,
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
    }
    return base
  },
  execute(input, context, variant) {
    return executeArrayRotation(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: ARRAY_ROTATION_COMPLEXITY,
  sourceCode: ARRAY_ROTATION_SOURCE_CODE,
  learning: ARRAY_ROTATION_LEARNING_METADATA,
}

export { ROTATION_DIRECTION_OPTIONS, ROTATION_STRATEGY_OPTIONS }
