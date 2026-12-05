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
import { LINKED_LIST_DELETION_COMPLEXITY } from "./complexity"
import { executeLinkedListDeletion } from "./execute"
import { LINKED_LIST_DELETION_LEARNING_METADATA } from "./learning"
import { LINKED_LIST_DELETION_CLASSIC_VALUES } from "./presets"
import {
  LINKED_LIST_DELETION_LIMITS,
  LINKED_LIST_DELETION_MODES,
  linkedListDeletionInputSchema,
  normalizeLinkedListDeletionMode,
  type LinkedListDeletionInput,
} from "./schema"
import { LINKED_LIST_DELETION_SOURCE_CODE } from "./source-code"

export const linkedListDeletionAlgorithm: AlgorithmDefinition<
  LinkedListDeletionInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "linked-list-deletion",
  version: 1,
  name: "Linked List Deletion",
  category: "linked-lists",
  description:
    "Unlink boundary, indexed, identity-selected, first-matching, or all-matching nodes cleanly and track detached and simulated-released memory history across all four linked-list topologies.",
  difficulty: "beginner",
  inputSchema: linkedListDeletionInputSchema,
  defaultInput: {
    values: [...LINKED_LIST_DELETION_CLASSIC_VALUES],
    kind: "singly",
    mode: "head",
    deleteIndex: LINKED_LIST_DELETION_LIMITS.defaultDeleteIndex,
    target: LINKED_LIST_DELETION_LIMITS.defaultTarget,
    seed: LINKED_LIST_DELETION_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description: "Initial integers in [-999999, 999999] (0 to 128 nodes).",
      minLength: 0,
      maxLength: 128,
      minValue: LINKED_LIST_DELETION_LIMITS.minValue,
      maxValue: LINKED_LIST_DELETION_LIMITS.maxValue,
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
      key: "deleteIndex",
      label: "Deletion index",
      description: "Zero-based index in [0, n - 1] used by indexed deletion.",
      min: 0,
      max: 127,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Target value matched in first-value or all-values deletion.",
      min: LINKED_LIST_DELETION_LIMITS.minValue,
      max: LINKED_LIST_DELETION_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "linked-list-delete-head",
    "linked-list-delete-tail",
    "linked-list-delete-index",
    "linked-list-delete-first",
    "linked-list-delete-all",
    "linked-list-delete-all-empty",
    "linked-list-delete-singleton",
    "linked-list-delete-missing",
    "linked-list-doubly",
    "linked-list-circular",
    "empty-array",
  ],
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  variants: LINKED_LIST_DELETION_MODES.map((m) => ({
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
    "nodeReleases",
    "nodesVisited",
    "nodeLookups",
    "valueReads",
    "comparisons",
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
  ],
  sourceCode: [...LINKED_LIST_DELETION_SOURCE_CODE],
  complexity: LINKED_LIST_DELETION_COMPLEXITY,
  learning: LINKED_LIST_DELETION_LEARNING_METADATA,
  createInitialState(input, seed, variant) {
    const kind = normalizeLinkedListKind(input.kind)
    const mode = normalizeLinkedListDeletionMode(input.mode ?? variant)
    const effectiveSeed = seed ?? input.seed ?? LINKED_LIST_DELETION_LIMITS.defaultSeed
    const state = createInitialArrayState(
      input.values,
      `Ready for ${mode} deletion on ${kind} list (${input.values.length} nodes).`,
      mode,
    )
    state.linkedListState = createInitialLinkedListMutationVisualizationState({
      algorithmKind: "deletion",
      values: input.values,
      kind,
      operation: mode,
      selectedNodeId: input.selectedNodeId ?? null,
      target: input.target ?? LINKED_LIST_DELETION_LIMITS.defaultTarget,
      deleteIndex: input.deleteIndex ?? 0,
      seed: effectiveSeed,
    })
    return state
  },
  execute: executeLinkedListDeletion,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}
