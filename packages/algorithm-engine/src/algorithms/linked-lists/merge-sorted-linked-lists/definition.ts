import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListMultiListState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_KINDS } from "../linked-list-traversal/schema"
import { MERGE_SORTED_COMPLEXITY } from "./complexity"
import { executeMergeSortedLinkedLists } from "./execute"
import { MERGE_SORTED_LEARNING_METADATA } from "./learning"
import {
  MERGE_SORTED_CLASSIC_A,
  MERGE_SORTED_CLASSIC_B,
} from "./presets"
import {
  MERGE_SORTED_LIMITS,
  MERGE_SORTED_STRATEGIES,
  mergeSortedLinkedListsInputSchema,
  normalizeMergeStrategy,
  type MergeSortedLinkedListsInput,
} from "./schema"
import { MERGE_SORTED_SOURCE_CODE } from "./source-code"

export const mergeSortedLinkedListsAlgorithm: AlgorithmDefinition<
  MergeSortedLinkedListsInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "merge-sorted-linked-lists",
  version: 1,
  name: "Merge Sorted Linked Lists",
  category: "linked-lists",
  difficulty: "intermediate",
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  defaultVariant: "iterative",
  variants: MERGE_SORTED_STRATEGIES.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
  })),
  description:
    "Merge two disjoint nondecreasing singly linked lists via sentinel-free iterative rewiring, recursive call-stack unwinding, or copy-based allocation while guaranteeing stability.",
  complexity: MERGE_SORTED_COMPLEXITY,
  inputSchema: mergeSortedLinkedListsInputSchema,
  defaultInput: {
    valuesA: [...MERGE_SORTED_CLASSIC_A],
    valuesB: [...MERGE_SORTED_CLASSIC_B],
    kind: "singly",
    strategy: "iterative",
    seed: MERGE_SORTED_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "valuesA",
      label: "Sorted List A",
      description: "Comma-separated nondecreasing signed integers in [-999999, 999999].",
      minLength: MERGE_SORTED_LIMITS.minNodes,
      maxLength: MERGE_SORTED_LIMITS.maxNodes,
      minValue: MERGE_SORTED_LIMITS.minValue,
      maxValue: MERGE_SORTED_LIMITS.maxValue,
    },
    {
      kind: "array",
      key: "valuesB",
      label: "Sorted List B",
      description: "Comma-separated nondecreasing signed integers in [-999999, 999999].",
      minLength: MERGE_SORTED_LIMITS.minNodes,
      maxLength: MERGE_SORTED_LIMITS.maxNodes,
      minValue: MERGE_SORTED_LIMITS.minValue,
      maxValue: MERGE_SORTED_LIMITS.maxValue,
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
    "linked-list-merge-classic",
    "linked-list-merge-equal",
    "linked-list-merge-disjoint-ranges",
    "linked-list-merge-empty-left",
    "linked-list-merge-both-empty",
    "linked-list-merge-signed",
  ],
  limits: {
    minArrayLength: MERGE_SORTED_LIMITS.minNodes,
    maxArrayLength: MERGE_SORTED_LIMITS.maxNodes,
    maxTraceEvents: 12_000,
    generationTimeoutMs: 4_000,
  },
  metricKeys: [
    "valueReads",
    "valueComparisons",
    "comparisons",
    "nextReferenceReads",
    "nextReferenceWrites",
    "pointerAssignments",
    "nullChecks",
    "headAssignments",
    "tailAssignments",
    "nodeAllocations",
    "nodeReleases",
    "recursiveCalls",
    "maxRecursionDepth",
  ],
  sourceCode: [...MERGE_SORTED_SOURCE_CODE],
  learning: MERGE_SORTED_LEARNING_METADATA,
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: false,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: true,
    supportsGraphInteraction: true,
    supportsExport: false,
  },
  createInitialState: (rawInput, seed = MERGE_SORTED_LIMITS.defaultSeed, variant) => {
    const parsed = mergeSortedLinkedListsInputSchema.parse(rawInput)
    const valuesA = parsed.valuesA ?? MERGE_SORTED_CLASSIC_A
    const valuesB = parsed.valuesB ?? MERGE_SORTED_CLASSIC_B
    const base = createInitialArrayState([...valuesA, ...valuesB])
    base.linkedListState = createInitialLinkedListMultiListState({
      algorithmKind: "merge-sorted-linked-lists",
      operation: normalizeMergeStrategy(variant ?? parsed.strategy),
      valuesA,
      valuesB,
      seed: parsed.seed ?? seed,
    })
    return base
  },
  execute: (input, context, variant) =>
    executeMergeSortedLinkedLists(input, context, variant),
  reduce: applyUniversalEvent,
}
