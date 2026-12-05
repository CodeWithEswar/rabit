import type {
  AlgorithmDefinition,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListVisualizationState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_TRAVERSAL_COMPLEXITY } from "./complexity"
import { executeLinkedListTraversal } from "./execute"
import { LINKED_LIST_TRAVERSAL_LEARNING_METADATA } from "./learning"
import { LINKED_LIST_TRAVERSAL_CLASSIC_VALUES } from "./presets"
import {
  LINKED_LIST_KINDS,
  LINKED_LIST_TRAVERSAL_LIMITS,
  LINKED_LIST_TRAVERSAL_OPERATIONS,
  linkedListTraversalInputSchema,
  normalizeLinkedListDirection,
  normalizeLinkedListKind,
  normalizeLinkedListOperation,
  type LinkedListTraversalInput,
} from "./schema"
import {
  LINKED_LIST_TRAVERSAL_SOURCE_CODE,
  getLinkedListTraversalSourceCode,
} from "./source-code"

export const linkedListTraversalAlgorithm: AlgorithmDefinition<
  LinkedListTraversalInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "linked-list-traversal",
  version: 1,
  name: "Linked List Traversal",
  category: "linked-lists",
  description:
    "Pointer-driven node traversal across singly, doubly, circular-singly, and circular-doubly linked lists with forward, backward, bounded, aggregation, search, and noncontiguous simulated memory inspection.",
  difficulty: "beginner",
  inputSchema: linkedListTraversalInputSchema,
  defaultInput: {
    values: [...LINKED_LIST_TRAVERSAL_CLASSIC_VALUES],
    kind: "singly",
    direction: "forward",
    operation: "visit",
    visitLimit: LINKED_LIST_TRAVERSAL_LIMITS.defaultVisitLimit,
    target: LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget,
    seed: LINKED_LIST_TRAVERSAL_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description:
        "Comma-separated signed integers in [-999999, 999999] (0 to 128 nodes).",
      minLength: LINKED_LIST_TRAVERSAL_LIMITS.minNodes,
      maxLength: LINKED_LIST_TRAVERSAL_LIMITS.maxNodes,
      minValue: LINKED_LIST_TRAVERSAL_LIMITS.minValue,
      maxValue: LINKED_LIST_TRAVERSAL_LIMITS.maxValue,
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
      key: "visitLimit",
      label: "Visit limit (k)",
      description: "Maximum visits executed in bounded traversal (0..128).",
      min: LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit,
      max: LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target value",
      description: "Target searched or counted in frequency / first-occurrence modes.",
      min: LINKED_LIST_TRAVERSAL_LIMITS.minValue,
      max: LINKED_LIST_TRAVERSAL_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "linked-list-basic",
    "linked-list-doubly",
    "linked-list-circular",
    "linked-list-duplicates",
    "linked-list-signed",
    "all-equal",
    "linked-list-singleton",
    "empty-array",
    "random",
  ],
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  variants: LINKED_LIST_TRAVERSAL_OPERATIONS.map((op) => ({
    id: op.id,
    label: op.label,
    description: op.description,
  })),
  defaultVariant: "visit",
  limits: {
    minArrayLength: LINKED_LIST_TRAVERSAL_LIMITS.minNodes,
    maxArrayLength: LINKED_LIST_TRAVERSAL_LIMITS.maxNodes,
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
    "nodesVisited",
    "nodeLookups",
    "valueReads",
    "nextReferenceReads",
    "prevReferenceReads",
    "referenceReads",
    "pointerAssignments",
    "comparisons",
    "accumulatorAdditions",
    "countIncrements",
    "divisions",
    "nodeAllocations",
    "nodeReleases",
    "referenceWrites",
  ],
  sourceCode: [...LINKED_LIST_TRAVERSAL_SOURCE_CODE],
  complexity: LINKED_LIST_TRAVERSAL_COMPLEXITY,
  learning: LINKED_LIST_TRAVERSAL_LEARNING_METADATA,
  createInitialState(input, seed, variant) {
    const kind = normalizeLinkedListKind(input.kind)
    const direction = normalizeLinkedListDirection(input.direction, kind)
    const operation = normalizeLinkedListOperation(input.operation ?? variant)
    const effectiveSeed = seed ?? input.seed ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultSeed
    const state = createInitialArrayState(
      input.values,
      `Ready to traverse ${input.values.length} node(s) (${kind}, ${direction}, ${operation}).`,
      operation,
    )
    state.linkedListState = createInitialLinkedListVisualizationState({
      values: input.values,
      kind,
      direction,
      operation,
      target: input.target ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget,
      visitLimit: input.visitLimit ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultVisitLimit,
      seed: effectiveSeed,
    })
    return state
  },
  execute: executeLinkedListTraversal,
  reduce(state, event): UniversalVisualizationState {
    return applyUniversalEvent(state, event)
  },
}

export { getLinkedListTraversalSourceCode }
