import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialArrayInsertionState } from "../../../structures/arrays/array-insertion-reducer"
import { slotsToNullableItems } from "../../../structures/arrays/array-storage"
import { ARRAY_INSERTION_COMPLEXITY } from "./complexity"
import { executeArrayInsertion } from "./execute"
import { ARRAY_INSERTION_LEARNING_METADATA } from "./learning"
import {
  ARRAY_INSERTION_CLASSIC_CAPACITY,
  ARRAY_INSERTION_CLASSIC_INDEX,
  ARRAY_INSERTION_CLASSIC_VALUE,
  ARRAY_INSERTION_CLASSIC_VALUES,
} from "./presets"
import {
  ARRAY_INSERTION_INPUT_LIMITS,
  STORAGE_MODES,
  arrayInsertionInputSchema,
  normalizeStorageMode,
  type ArrayInsertionInput,
} from "./schema"
import {
  ARRAY_INSERTION_SOURCE_CODE,
  getArrayInsertionSourceCode,
} from "./source-code"

export const arrayInsertionAlgorithm: AlgorithmDefinition<
  ArrayInsertionInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "array-insertion",
  version: 1,
  name: "Array Insertion",
  category: "arrays",
  description:
    "Capacity-aware array insertion demonstrating logical length vs. capacity, right-to-left copy shifting, fixed-capacity overflow, and geometric 2x dynamic relocation.",
  difficulty: "beginner",
  inputSchema: arrayInsertionInputSchema,
  defaultInput: {
    values: [...ARRAY_INSERTION_CLASSIC_VALUES],
    capacity: ARRAY_INSERTION_CLASSIC_CAPACITY,
    insertionIndex: ARRAY_INSERTION_CLASSIC_INDEX,
    insertionValue: ARRAY_INSERTION_CLASSIC_VALUE,
    storageMode: "fixed",
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array values",
      minLength: ARRAY_INSERTION_INPUT_LIMITS.minArrayLength,
      maxLength: ARRAY_INSERTION_INPUT_LIMITS.maxArrayLength,
      minValue: ARRAY_INSERTION_INPUT_LIMITS.minValue,
      maxValue: ARRAY_INSERTION_INPUT_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "storageMode",
      label: "Storage mode",
      description:
        "Choose fixed-capacity rejection or geometric 2x dynamic allocation.",
      options: STORAGE_MODES.map((m) => ({
        value: m.id,
        label: m.label,
      })),
    },
    {
      kind: "integer",
      key: "insertionValue",
      label: "Insert value",
      min: ARRAY_INSERTION_INPUT_LIMITS.minValue,
      max: ARRAY_INSERTION_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "insertionIndex",
      label: "Insertion index",
      min: 0,
      max: ARRAY_INSERTION_INPUT_LIMITS.maxArrayLength,
    },
    {
      kind: "integer",
      key: "capacity",
      label: "Capacity",
      min: 0,
      max: ARRAY_INSERTION_INPUT_LIMITS.maxCapacity,
    },
  ],
  supportedPresets: [
    "insertion-basic",
    "fixed-full",
    "dynamic-full",
    "duplicates-array",
    "negative-values",
    "mixed",
    "single-element",
    "empty-array",
    "empty-zero-cap",
    "random",
  ],
  defaultVariant: "fixed",
  variants: STORAGE_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  limits: {
    minArrayLength: ARRAY_INSERTION_INPUT_LIMITS.minArrayLength,
    maxArrayLength: ARRAY_INSERTION_INPUT_LIMITS.maxArrayLength,
  },
  rendererId: "array-memory",
  supportedRenderers: ["array-memory", "array-cells"],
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
  metricKeys: [
    "shifts",
    "reads",
    "writes",
    "insertions",
    "relocationCopies",
    "allocationCount",
    "lengthUpdates",
    "capacityChecks",
    "peakStorageSlots",
  ],
  sourceCode: [...ARRAY_INSERTION_SOURCE_CODE],
  complexity: ARRAY_INSERTION_COMPLEXITY,
  learning: ARRAY_INSERTION_LEARNING_METADATA,
  createInitialState(input, _seed, variant) {
    const storageMode = normalizeStorageMode(variant ?? input.storageMode)
    const n = input.values.length
    const capacity =
      typeof input.capacity === "number" && Number.isInteger(input.capacity)
        ? Math.max(n, Math.min(ARRAY_INSERTION_INPUT_LIMITS.maxCapacity, input.capacity))
        : Math.max(ARRAY_INSERTION_CLASSIC_CAPACITY, n)
    const insertionIndex =
      typeof input.insertionIndex === "number" &&
      Number.isInteger(input.insertionIndex)
        ? Math.max(0, Math.min(n, input.insertionIndex))
        : Math.min(n, ARRAY_INSERTION_CLASSIC_INDEX)
    const insertionValue =
      typeof input.insertionValue === "number" &&
      Number.isInteger(input.insertionValue)
        ? input.insertionValue
        : ARRAY_INSERTION_CLASSIC_VALUE

    const state = createInitialArrayState(
      input.values,
      `Ready to insert ${insertionValue} at [${insertionIndex}] (n=${n}, C=${capacity}, ${storageMode}).`,
      storageMode,
    )
    const insState = createInitialArrayInsertionState({
      values: input.values,
      capacity,
      insertionIndex,
      insertionValue,
      storageMode,
    })
    state.arrayInsertionState = insState
    state.slots = slotsToNullableItems(insState.storage)
    state.insertionIndex = insertionIndex
    state.variables = {
      length: { name: "length", value: n, valueType: "number", scope: "array" },
      capacity: {
        name: "capacity",
        value: capacity,
        valueType: "number",
        scope: "array",
      },
      insertionIndex: {
        name: "insertionIndex",
        value: insertionIndex,
        valueType: "number",
        scope: "array",
      },
      insertionValue: {
        name: "insertionValue",
        value: insertionValue,
        valueType: "number",
        scope: "array",
      },
    }
    return state
  },
  execute: executeArrayInsertion,
  reduce: applyUniversalEvent,
}

export { getArrayInsertionSourceCode }
