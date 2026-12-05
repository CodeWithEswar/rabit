import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListPointerAnalysisState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_KINDS } from "../linked-list-traversal/schema"
import { FIND_MIDDLE_NODE_COMPLEXITY } from "./complexity"
import { executeFindMiddleNode } from "./execute"
import { FIND_MIDDLE_NODE_LEARNING_METADATA } from "./learning"
import { FIND_MIDDLE_NODE_CLASSIC_VALUES } from "./presets"
import {
  FIND_MIDDLE_NODE_LIMITS,
  FIND_MIDDLE_NODE_POLICIES,
  FIND_MIDDLE_NODE_STRATEGIES,
  findMiddleNodeInputSchema,
  normalizeFindMiddlePolicy,
  normalizeFindMiddleStrategy,
  type FindMiddleNodeInput,
} from "./schema"
import { FIND_MIDDLE_NODE_SOURCE_CODE } from "./source-code"

export const findMiddleNodeAlgorithm: AlgorithmDefinition<
  FindMiddleNodeInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "find-middle-node",
  version: 1,
  name: "Find Middle Node",
  category: "linked-lists",
  description:
    "Locate the middle node of a linear singly or doubly linked list using 1×/2× Fast & Slow pointers or Two-Pass counting with explicit First vs. Second middle policy.",
  difficulty: "beginner",
  inputSchema: findMiddleNodeInputSchema,
  defaultInput: {
    values: [...FIND_MIDDLE_NODE_CLASSIC_VALUES],
    kind: "singly",
    strategy: "fast-slow",
    policy: "second",
    cycleEnabled: false,
    seed: FIND_MIDDLE_NODE_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description:
        "Comma-separated signed integers in [-999999, 999999] (0 to 128 nodes).",
      minLength: FIND_MIDDLE_NODE_LIMITS.minNodes,
      maxLength: FIND_MIDDLE_NODE_LIMITS.maxNodes,
      minValue: FIND_MIDDLE_NODE_LIMITS.minValue,
      maxValue: FIND_MIDDLE_NODE_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "kind",
      label: "List type",
      description: "Linear singly or doubly linked topology.",
      options: LINKED_LIST_KINDS.filter((k) => !k.id.startsWith("circular")).map(
        (k) => ({ value: k.id, label: k.label }),
      ),
    },
    {
      kind: "enum",
      key: "policy",
      label: "Middle policy",
      description: "Choose whether even lengths select index (n/2)-1 or n/2.",
      options: FIND_MIDDLE_NODE_POLICIES.map((p) => ({
        value: p.id,
        label: p.label,
      })),
    },
  ],
  supportedPresets: [
    "linked-list-middle-odd",
    "linked-list-middle-even",
    "linked-list-middle-duplicates",
    "linked-list-middle-singleton",
    "linked-list-middle-empty",
    "linked-list-doubly",
    "random",
  ],
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  variants: FIND_MIDDLE_NODE_STRATEGIES.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
  })),
  defaultVariant: "fast-slow",
  limits: {
    minArrayLength: FIND_MIDDLE_NODE_LIMITS.minNodes,
    maxArrayLength: FIND_MIDDLE_NODE_LIMITS.maxNodes,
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
    supportsCallStack: false,
    supportsGraphInteraction: true,
    supportsExport: false,
  },
  complexity: FIND_MIDDLE_NODE_COMPLEXITY,
  metricKeys: [
    "nextReferenceReads",
    "referenceReads",
    "pointerAssignments",
    "pointerMovements",
    "slowPointerMoves",
    "fastPointerMoves",
    "nullChecks",
    "completedIterations",
    "countIncrements",
    "divisionOperations",
    "referenceWrites",
    "nodeAllocations",
    "nodeReleases",
  ],
  sourceCode: [...FIND_MIDDLE_NODE_SOURCE_CODE],
  learning: FIND_MIDDLE_NODE_LEARNING_METADATA,
  createInitialState: (rawInput, seed = FIND_MIDDLE_NODE_LIMITS.defaultSeed, variant) => {
    const parsed = findMiddleNodeInputSchema.parse(rawInput)
    const base = createInitialArrayState(parsed.values)
    const strategy = normalizeFindMiddleStrategy(parsed.strategy ?? variant)
    const policy = normalizeFindMiddlePolicy(parsed.policy)
    return {
      ...base,
      linkedListState: createInitialLinkedListPointerAnalysisState({
        algorithmKind: "find-middle-node",
        values: parsed.values,
        kind: parsed.kind,
        operation: strategy,
        topologyPolicy: "linear-only",
        cycleEnabled: false,
        middlePolicy: policy,
        seed: parsed.seed ?? seed,
      }),
    }
  },
  execute: executeFindMiddleNode,
  reduce: applyUniversalEvent,
}
