import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListMultiListState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_KINDS } from "../linked-list-traversal/schema"
import { INTERSECTION_COMPLEXITY } from "./complexity"
import { executeIntersectionOfLinkedLists } from "./execute"
import { INTERSECTION_LEARNING_METADATA } from "./learning"
import {
  INTERSECTION_CLASSIC_PREFIX_A,
  INTERSECTION_CLASSIC_PREFIX_B,
  INTERSECTION_CLASSIC_SHARED,
} from "./presets"
import {
  INTERSECTION_LIMITS,
  INTERSECTION_STRATEGIES,
  intersectionInputSchema,
  normalizeIntersectionStrategy,
  type IntersectionInput,
} from "./schema"
import { INTERSECTION_SOURCE_CODE } from "./source-code"

export const intersectionOfLinkedListsAlgorithm: AlgorithmDefinition<
  IntersectionInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "intersection-of-linked-lists",
  version: 1,
  name: "Intersection of Linked Lists",
  category: "linked-lists",
  difficulty: "intermediate",
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  defaultVariant: "pointer-switching",
  variants: INTERSECTION_STRATEGIES.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
  })),
  description:
    "Detect the first shared NodeId across two linear singly linked lists using Θ(1)-space null-to-head pointer switching, explicit length alignment, or an O(m) identity visited set in strictly read-only execution.",
  complexity: INTERSECTION_COMPLEXITY,
  inputSchema: intersectionInputSchema,
  defaultInput: {
    prefixA: [...INTERSECTION_CLASSIC_PREFIX_A],
    prefixB: [...INTERSECTION_CLASSIC_PREFIX_B],
    sharedSuffix: [...INTERSECTION_CLASSIC_SHARED],
    kind: "singly",
    strategy: "pointer-switching",
    seed: INTERSECTION_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "prefixA",
      label: "Exclusive Prefix A",
      description: "Distinct prefix nodes owned strictly by List A.",
      minLength: 0,
      maxLength: INTERSECTION_LIMITS.maxNodes,
      minValue: INTERSECTION_LIMITS.minValue,
      maxValue: INTERSECTION_LIMITS.maxValue,
    },
    {
      kind: "array",
      key: "prefixB",
      label: "Exclusive Prefix B",
      description: "Distinct prefix nodes owned strictly by List B.",
      minLength: 0,
      maxLength: INTERSECTION_LIMITS.maxNodes,
      minValue: INTERSECTION_LIMITS.minValue,
      maxValue: INTERSECTION_LIMITS.maxValue,
    },
    {
      kind: "array",
      key: "sharedSuffix",
      label: "Shared Suffix C",
      description: "Common downstream nodes shared identically by A and B (empty = disjoint).",
      minLength: 0,
      maxLength: INTERSECTION_LIMITS.maxNodes,
      minValue: INTERSECTION_LIMITS.minValue,
      maxValue: INTERSECTION_LIMITS.maxValue,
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
    "linked-list-intersection-classic",
    "linked-list-intersection-disjoint",
    "linked-list-intersection-shared-head",
    "linked-list-intersection-one-empty-prefix",
    "linked-list-intersection-equal-values",
    "linked-list-intersection-empty",
  ],
  limits: {
    minArrayLength: INTERSECTION_LIMITS.minNodes,
    maxArrayLength: INTERSECTION_LIMITS.maxNodes,
    maxTraceEvents: 12_000,
    generationTimeoutMs: 4_000,
  },
  metricKeys: [
    "identityComparisons",
    "pointerComparisons",
    "headSwitches",
    "nextReferenceReads",
    "pointerAssignments",
    "pointerMovements",
    "nullChecks",
    "completedIterations",
    "setInsertions",
    "setLookups",
    "maxSetSize",
    "countIncrements",
  ],
  sourceCode: [...INTERSECTION_SOURCE_CODE],
  learning: INTERSECTION_LEARNING_METADATA,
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
  createInitialState: (rawInput, seed = INTERSECTION_LIMITS.defaultSeed, variant) => {
    const parsed = intersectionInputSchema.parse(rawInput)
    const prefixA = parsed.prefixA ?? INTERSECTION_CLASSIC_PREFIX_A
    const prefixB = parsed.prefixB ?? INTERSECTION_CLASSIC_PREFIX_B
    const sharedSuffix = parsed.sharedSuffix ?? INTERSECTION_CLASSIC_SHARED
    const base = createInitialArrayState([...prefixA, ...sharedSuffix])
    base.linkedListState = createInitialLinkedListMultiListState({
      algorithmKind: "intersection-of-linked-lists",
      operation: normalizeIntersectionStrategy(variant ?? parsed.strategy),
      prefixA,
      prefixB,
      sharedSuffix,
      seed: parsed.seed ?? seed,
    })
    return base
  },
  execute: (input, context, variant) =>
    executeIntersectionOfLinkedLists(input, context, variant),
  reduce: applyUniversalEvent,
}
