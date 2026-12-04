import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialArrayDeletionState } from "../../../structures/arrays/array-deletion-reducer"
import { slotsToNullableItems } from "../../../structures/arrays/array-storage"
import { ARRAY_DELETION_COMPLEXITY } from "./complexity"
import { executeArrayDeletion } from "./execute"
import { ARRAY_DELETION_LEARNING_METADATA } from "./learning"
import {
  ARRAY_DELETION_CLASSIC_CAPACITY,
  ARRAY_DELETION_CLASSIC_INDEX,
  ARRAY_DELETION_CLASSIC_VALUES,
} from "./presets"
import {
  ARRAY_DELETION_INPUT_LIMITS,
  DELETION_MODE_OPTIONS,
  arrayDeletionInputSchema,
  normalizeDeletionStorageMode,
  normalizeShrinkPolicy,
  type ArrayDeletionInput,
} from "./schema"
import { ARRAY_DELETION_SOURCE_CODE } from "./source-code"

export const arrayDeletionAlgorithm: AlgorithmDefinition<
  ArrayDeletionInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "array-deletion",
  version: 1,
  name: "Array Deletion",
  category: "arrays",
  description:
    "Capacity-aware array deletion covering left-shift indexed removal, sequential search first-occurrence deletion, two-pointer stable compaction, trailing-slot clearing, and optional quarter-full shrinking.",
  difficulty: "beginner",
  inputSchema: arrayDeletionInputSchema,
  defaultInput: {
    values: [...ARRAY_DELETION_CLASSIC_VALUES],
    capacity: ARRAY_DELETION_CLASSIC_CAPACITY,
    storageMode: "fixed",
    shrinkPolicy: "disabled",
    operation: {
      kind: "index",
      index: ARRAY_DELETION_CLASSIC_INDEX,
    },
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array values",
      minLength: ARRAY_DELETION_INPUT_LIMITS.minArrayLength,
      maxLength: ARRAY_DELETION_INPUT_LIMITS.maxArrayLength,
      minValue: ARRAY_DELETION_INPUT_LIMITS.minValue,
      maxValue: ARRAY_DELETION_INPUT_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "storageMode",
      label: "Storage mode",
      description:
        "Choose fixed-capacity storage or dynamic storage with optional quarter-full shrinking.",
      options: [
        { value: "fixed", label: "Fixed capacity" },
        { value: "dynamic", label: "Dynamic capacity" },
      ],
    },
    {
      kind: "enum",
      key: "shrinkPolicy",
      label: "Shrink policy",
      description:
        "Keep capacity fixed or shrink once at quarter occupancy (4n <= C).",
      options: [
        { value: "disabled", label: "Shrink disabled" },
        { value: "quarter-full", label: "Quarter-full shrinking" },
      ],
    },
    {
      kind: "integer",
      key: "capacity",
      label: "Capacity",
      min: 0,
      max: ARRAY_DELETION_INPUT_LIMITS.maxCapacity,
    },
  ],
  supportedPresets: [
    "deletion-basic",
    "deletion-duplicates",
    "deletion-all-matching",
    "deletion-no-matching",
    "negative-values",
    "mixed",
    "deletion-shrink-threshold",
    "single-element",
    "empty-array",
    "random",
  ],
  defaultVariant: "fixed",
  variants: [
    {
      id: "fixed",
      label: "Fixed capacity",
      description:
        "Removes elements in-place, clears unused trailing slots, and keeps allocated capacity constant.",
    },
    {
      id: "dynamic",
      label: "Dynamic capacity",
      description:
        "Supports optional quarter-full shrinking with dual-buffer relocation when occupancy falls to 4n <= C.",
    },
  ],
  limits: {
    minArrayLength: ARRAY_DELETION_INPUT_LIMITS.minArrayLength,
    maxArrayLength: ARRAY_DELETION_INPUT_LIMITS.maxArrayLength,
  },
  rendererId: "array-memory",
  supportedRenderers: ["array-memory", "array-cells"],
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
    "shifts",
    "slotClears",
    "removedElements",
    "comparisons",
    "relocationCopies",
    "allocationCount",
    "lengthUpdates",
    "capacityUpdates",
    "peakStorageSlots",
  ],
  createInitialState(input, _seed, variant) {
    const parsed = arrayDeletionInputSchema.safeParse(input)
    const fallback = this.defaultInput
    const values = parsed.success ? parsed.data.values : fallback.values
    const capacity = parsed.success
      ? parsed.data.capacity
      : Math.max(fallback.capacity, values.length)
    const operation = parsed.success
      ? parsed.data.operation
      : values.length > 0
        ? {
            kind: "index" as const,
            index: Math.min(fallback.operation.kind === "index" ? fallback.operation.index : 0, values.length - 1),
          }
        : {
            kind: "value" as const,
            value: ARRAY_DELETION_INPUT_LIMITS.defaultTargetValue,
            occurrence: "first" as const,
          }
    const storageMode = normalizeDeletionStorageMode(
      variant ?? (parsed.success ? parsed.data.storageMode : fallback.storageMode),
    )
    const shrinkPolicy =
      storageMode === "dynamic"
        ? normalizeShrinkPolicy(
            parsed.success ? parsed.data.shrinkPolicy : fallback.shrinkPolicy,
          )
        : "disabled"

    const base = createInitialArrayState(
      values,
      `Initialized array deletion (${storageMode} capacity, cap=${capacity}).`,
      storageMode,
    )
    const delState = createInitialArrayDeletionState({
      values,
      capacity,
      operation,
      storageMode,
      shrinkPolicy,
    })
    base.arrayDeletionState = delState
    base.slots = slotsToNullableItems(delState.storage)
    base.variables = {
      length: {
        name: "length",
        value: values.length,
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
      mode: {
        name: "mode",
        value:
          operation.kind === "index"
            ? `index[${operation.index}]`
            : `${operation.occurrence}(${operation.value})`,
        valueType: "string",
        scope: "array",
        changedAtStep: -1,
      },
      shrinkPolicy: {
        name: "shrinkPolicy",
        value: shrinkPolicy,
        valueType: "string",
        scope: "array",
        changedAtStep: -1,
      },
    }
    return base
  },
  execute(input, context, variant) {
    return executeArrayDeletion(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: ARRAY_DELETION_COMPLEXITY,
  sourceCode: ARRAY_DELETION_SOURCE_CODE,
  learning: ARRAY_DELETION_LEARNING_METADATA,
}

export { DELETION_MODE_OPTIONS }
