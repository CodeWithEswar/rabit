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
import { LINKED_LIST_REVERSAL_COMPLEXITY } from "./complexity"
import { executeLinkedListReversal } from "./execute"
import { LINKED_LIST_REVERSAL_LEARNING_METADATA } from "./learning"
import { LINKED_LIST_REVERSAL_CLASSIC_VALUES } from "./presets"
import {
  LINKED_LIST_REVERSAL_LIMITS,
  LINKED_LIST_REVERSAL_MODES,
  linkedListReversalInputSchema,
  normalizeLinkedListReversalMode,
  type LinkedListReversalInput,
} from "./schema"
import { LINKED_LIST_REVERSAL_SOURCE_CODE } from "./source-code"

export const linkedListReversalAlgorithm: AlgorithmDefinition<
  LinkedListReversalInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "linked-list-reversal",
  version: 1,
  name: "Linked List Reversal",
  category: "linked-lists",
  description:
    "Reverse next and prev pointer links in place across iterative, recursive call-stack, doubly, circular-singly, circular-doubly, and half-open sublist ranges with zero node allocations.",
  difficulty: "intermediate",
  inputSchema: linkedListReversalInputSchema,
  defaultInput: {
    values: [...LINKED_LIST_REVERSAL_CLASSIC_VALUES],
    kind: "singly",
    mode: "iterative-singly",
    sublistStart: 0,
    sublistEnd: 4,
    seed: LINKED_LIST_REVERSAL_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description: "Initial integers in [-999999, 999999] (0 to 128 nodes).",
      minLength: 0,
      maxLength: 128,
      minValue: LINKED_LIST_REVERSAL_LIMITS.minValue,
      maxValue: LINKED_LIST_REVERSAL_LIMITS.maxValue,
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
      key: "sublistStart",
      label: "Sublist start (inclusive)",
      description: "Inclusive start index in [0, n] for half-open [start, end) sublist reversal.",
      min: 0,
      max: 128,
    },
    {
      kind: "integer",
      key: "sublistEnd",
      label: "Sublist end (exclusive)",
      description: "Exclusive end index in [start, n] for half-open [start, end) sublist reversal.",
      min: 0,
      max: 128,
    },
  ],
  supportedPresets: [
    "linked-list-reverse-classic",
    "linked-list-reverse-empty",
    "linked-list-reverse-singleton",
    "linked-list-reverse-duplicates",
    "linked-list-reverse-sublist",
    "linked-list-reverse-sublist-full",
    "linked-list-reverse-sublist-noop",
    "linked-list-doubly",
    "linked-list-circular",
    "empty-array",
  ],
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  variants: LINKED_LIST_REVERSAL_MODES.map((m) => ({
    id: m.id,
    label: m.label,
    description: m.description,
  })),
  defaultVariant: "iterative-singly",
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
    maxTraceEvents: 10_000,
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
    supportsGraphInteraction: true,
    supportsExport: true,
  },
  metricKeys: [
    "nodesVisited",
    "nextReferenceReads",
    "prevReferenceReads",
    "referenceReads",
    "referenceWrites",
    "nextReferenceWrites",
    "prevReferenceWrites",
    "headAssignments",
    "tailAssignments",
    "pointerAssignments",
    "nodeAllocations",
    "nodeReleases",
    "recursiveCalls",
    "maxRecursionDepth",
  ],
  sourceCode: [...LINKED_LIST_REVERSAL_SOURCE_CODE],
  complexity: LINKED_LIST_REVERSAL_COMPLEXITY,
  learning: LINKED_LIST_REVERSAL_LEARNING_METADATA,
  createInitialState(input, seed, variant) {
    const kind = normalizeLinkedListKind(input.kind)
    const requestedVariant =
      variant && variant !== "default" ? variant : undefined
    const mode = normalizeLinkedListReversalMode(input.mode ?? requestedVariant, kind)
    const effectiveSeed = seed ?? input.seed ?? LINKED_LIST_REVERSAL_LIMITS.defaultSeed
    const state = createInitialArrayState(
      input.values,
      `Ready for ${mode} reversal on ${kind} list (${input.values.length} nodes).`,
      mode,
    )
    state.linkedListState = createInitialLinkedListMutationVisualizationState({
      algorithmKind: "reversal",
      values: input.values,
      kind,
      operation: mode,
      sublistStart: input.sublistStart ?? 0,
      sublistEnd: input.sublistEnd ?? input.values.length,
      seed: effectiveSeed,
    })
    return state
  },
  execute: executeLinkedListReversal,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}
