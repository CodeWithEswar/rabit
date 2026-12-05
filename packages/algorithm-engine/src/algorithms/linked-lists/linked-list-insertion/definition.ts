import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListMutationVisualizationState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_KINDS, normalizeLinkedListKind } from "../linked-list-traversal/schema"
import { LINKED_LIST_INSERTION_COMPLEXITY } from "./complexity"
import { executeLinkedListInsertion } from "./execute"
import { LINKED_LIST_INSERTION_LEARNING_METADATA } from "./learning"
import { LINKED_LIST_INSERTION_CLASSIC_VALUES } from "./presets"
import {
  LINKED_LIST_INSERTION_LIMITS,
  LINKED_LIST_INSERTION_MODES,
  linkedListInsertionInputSchema,
  normalizeLinkedListInsertionMode,
  type LinkedListInsertionInput,
} from "./schema"
import { LINKED_LIST_INSERTION_SOURCE_CODE } from "./source-code"

export const linkedListInsertionAlgorithm: AlgorithmDefinition<
  LinkedListInsertionInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "linked-list-insertion",
  version: 1,
  name: "Linked List Insertion",
  category: "linked-lists",
  description:
    "Allocate a detached node and rewire next/prev/head/tail references across singly, doubly, circular-singly, and circular-doubly linked lists without element shifting.",
  difficulty: "beginner",
  inputSchema: linkedListInsertionInputSchema,
  defaultInput: {
    values: [...LINKED_LIST_INSERTION_CLASSIC_VALUES],
    kind: "singly",
    mode: "head",
    insertValue: LINKED_LIST_INSERTION_LIMITS.defaultInsertValue,
    insertIndex: LINKED_LIST_INSERTION_LIMITS.defaultInsertIndex,
    target: LINKED_LIST_INSERTION_LIMITS.defaultTarget,
    seed: LINKED_LIST_INSERTION_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description: "Initial integers in [-999999, 999999] (0 to 127 nodes for insertion).",
      minLength: 0,
      maxLength: 127,
      minValue: LINKED_LIST_INSERTION_LIMITS.minValue,
      maxValue: LINKED_LIST_INSERTION_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "kind",
      label: "List type",
      description: "Topology invariant governing next, prev, head, and tail links.",
      options: LINKED_LIST_KINDS.map((k) => ({ value: k.id, label: k.label })),
    },
    {
      kind: "integer",
      key: "insertValue",
      label: "New node value",
      description: "Integer payload assigned to the newly allocated node.",
      min: LINKED_LIST_INSERTION_LIMITS.minValue,
      max: LINKED_LIST_INSERTION_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "insertIndex",
      label: "Insertion index",
      description: "Zero-based index in [0, n] used by indexed insertion.",
      min: 0,
      max: 128,
    },
  ],
  supportedPresets: [
    "linked-list-insert-head",
    "linked-list-insert-tail",
    "linked-list-insert-index",
    "linked-list-insert-empty",
    "linked-list-insert-after-value",
    "linked-list-insert-sorted",
    "linked-list-doubly",
    "linked-list-circular",
    "empty-array",
  ],
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  variants: LINKED_LIST_INSERTION_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  defaultVariant: "head",
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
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
    supportsGraphInteraction: true,
    supportsExport: true,
  },
  metricKeys: [
    "nodeAllocations",
    "nodeInitializations",
    "nodesVisited",
    "nextReferenceReads",
    "prevReferenceReads",
    "referenceReads",
    "referenceWrites",
    "nextReferenceWrites",
    "prevReferenceWrites",
    "headAssignments",
    "tailAssignments",
    "sizeUpdates",
    "pointerAssignments",
    "comparisons",
  ],
  sourceCode: [...LINKED_LIST_INSERTION_SOURCE_CODE],
  complexity: LINKED_LIST_INSERTION_COMPLEXITY,
  learning: LINKED_LIST_INSERTION_LEARNING_METADATA,
  createInitialState(input, seed, variant) {
    const kind = normalizeLinkedListKind(input.kind)
    const mode = normalizeLinkedListInsertionMode(input.mode ?? variant)
    const effectiveSeed = seed ?? input.seed ?? LINKED_LIST_INSERTION_LIMITS.defaultSeed
    const state = createInitialArrayState(
      input.values,
      `Ready for ${mode} insertion of ${input.insertValue} into ${kind} list.`,
      mode,
    )
    state.linkedListState = createInitialLinkedListMutationVisualizationState({
      algorithmKind: "insertion",
      values: input.values,
      kind,
      operation: mode,
      selectedNodeId: input.selectedNodeId ?? null,
      target: input.target ?? LINKED_LIST_INSERTION_LIMITS.defaultTarget,
      insertValue: input.insertValue ?? LINKED_LIST_INSERTION_LIMITS.defaultInsertValue,
      insertIndex: input.insertIndex ?? input.values.length,
      seed: effectiveSeed,
    })
    return state
  },
  execute: executeLinkedListInsertion,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}
