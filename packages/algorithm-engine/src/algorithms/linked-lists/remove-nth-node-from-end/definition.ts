import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListMultiListState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_KINDS } from "../linked-list-traversal/schema"
import { REMOVE_NTH_COMPLEXITY } from "./complexity"
import { executeRemoveNthNodeFromEnd } from "./execute"
import { REMOVE_NTH_LEARNING_METADATA } from "./learning"
import { REMOVE_NTH_CLASSIC_VALUES } from "./presets"
import {
  normalizeRemoveNthStrategy,
  REMOVE_NTH_LIMITS,
  REMOVE_NTH_STRATEGIES,
  removeNthNodeInputSchema,
  type RemoveNthNodeInput,
} from "./schema"
import { REMOVE_NTH_SOURCE_CODE } from "./source-code"

export const removeNthNodeFromEndAlgorithm: AlgorithmDefinition<
  RemoveNthNodeInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "remove-nth-node-from-end",
  version: 1,
  name: "Remove Nth Node from End",
  category: "linked-lists",
  difficulty: "intermediate",
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  defaultVariant: "one-pass",
  variants: REMOVE_NTH_STRATEGIES.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
  })),
  description:
    "Remove the N-th node from the end of a linear singly linked list via one-pass fixed-gap pointers or two-pass length counting while preserving survivor identities.",
  complexity: REMOVE_NTH_COMPLEXITY,
  inputSchema: removeNthNodeInputSchema,
  defaultInput: {
    values: [...REMOVE_NTH_CLASSIC_VALUES],
    kind: "singly",
    requestedN: REMOVE_NTH_LIMITS.defaultN,
    strategy: "one-pass",
    seed: REMOVE_NTH_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description: "Comma-separated signed integers in [-999999, 999999].",
      minLength: REMOVE_NTH_LIMITS.minNodes,
      maxLength: REMOVE_NTH_LIMITS.maxNodes,
      minValue: REMOVE_NTH_LIMITS.minValue,
      maxValue: REMOVE_NTH_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "requestedN",
      label: "N from end (1..L)",
      description: "1-based offset from tail (1 = tail, L = head).",
      min: 1,
      max: REMOVE_NTH_LIMITS.maxNodes,
    },
    {
      kind: "enum",
      key: "kind",
      label: "List type",
      description: "Linear singly linked topology required.",
      options: LINKED_LIST_KINDS.map((k) => ({ value: k.id, label: k.label })),
    },
  ],
  supportedPresets: [
    "linked-list-nth-classic",
    "linked-list-nth-head",
    "linked-list-nth-tail",
    "linked-list-nth-singleton",
    "linked-list-nth-duplicates",
    "linked-list-nth-signed",
  ],
  limits: {
    minArrayLength: REMOVE_NTH_LIMITS.minNodes,
    maxArrayLength: REMOVE_NTH_LIMITS.maxNodes,
    maxTraceEvents: 12_000,
    generationTimeoutMs: 4_000,
  },
  metricKeys: [
    "nextReferenceReads",
    "nextReferenceWrites",
    "pointerAssignments",
    "slowPointerMoves",
    "fastPointerMoves",
    "nullChecks",
    "headAssignments",
    "tailAssignments",
    "sizeUpdates",
    "nodeReleases",
  ],
  sourceCode: [...REMOVE_NTH_SOURCE_CODE],
  learning: REMOVE_NTH_LEARNING_METADATA,
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: false,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: false,
    supportsGraphInteraction: true,
    supportsExport: false,
  },
  createInitialState: (rawInput, seed = REMOVE_NTH_LIMITS.defaultSeed, variant) => {
    const parsed = removeNthNodeInputSchema.parse(rawInput)
    const values = parsed.values ?? REMOVE_NTH_CLASSIC_VALUES
    const base = createInitialArrayState(values)
    base.linkedListState = createInitialLinkedListMultiListState({
      algorithmKind: "remove-nth-node-from-end",
      operation: normalizeRemoveNthStrategy(variant ?? parsed.strategy),
      valuesA: values,
      requestedN: parsed.requestedN ?? REMOVE_NTH_LIMITS.defaultN,
      seed: parsed.seed ?? seed,
    })
    return base
  },
  execute: (input, context, variant) =>
    executeRemoveNthNodeFromEnd(input, context, variant),
  reduce: applyUniversalEvent,
}
