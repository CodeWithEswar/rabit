import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListPointerAnalysisState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_KINDS } from "../linked-list-traversal/schema"
import { CYCLE_REMOVAL_COMPLEXITY } from "./complexity"
import { executeCycleRemoval } from "./execute"
import { CYCLE_REMOVAL_LEARNING_METADATA } from "./learning"
import { CYCLE_REMOVAL_CLASSIC_VALUES } from "./presets"
import {
  CYCLE_REMOVAL_LIMITS,
  CYCLE_REMOVAL_VARIANTS,
  cycleRemovalInputSchema,
  type CycleRemovalInput,
} from "./schema"
import { CYCLE_REMOVAL_SOURCE_CODE } from "./source-code"

export const cycleRemovalAlgorithm: AlgorithmDefinition<
  CycleRemovalInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "cycle-removal",
  version: 1,
  name: "Cycle Removal",
  category: "linked-lists",
  description:
    "Detect a cycle with Floyd's algorithm, locate the cycle-closing predecessor, set predecessor.next = null in-place, restore terminal tail metadata, and preserve every original node identity.",
  difficulty: "intermediate",
  inputSchema: cycleRemovalInputSchema,
  defaultInput: {
    values: [...CYCLE_REMOVAL_CLASSIC_VALUES],
    kind: "singly",
    cycleEnabled: true,
    cycleEntryIndex: CYCLE_REMOVAL_LIMITS.defaultCycleEntryIndex,
    confirmLinearizeCircular: false,
    seed: CYCLE_REMOVAL_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description:
        "Comma-separated signed integers in [-999999, 999999] (0 to 128 nodes).",
      minLength: CYCLE_REMOVAL_LIMITS.minNodes,
      maxLength: CYCLE_REMOVAL_LIMITS.maxNodes,
      minValue: CYCLE_REMOVAL_LIMITS.minValue,
      maxValue: CYCLE_REMOVAL_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "kind",
      label: "List type",
      description: "Singly linear, lasso, or intentional circular singly list.",
      options: LINKED_LIST_KINDS.filter((k) => !k.id.includes("doubly")).map(
        (k) => ({ value: k.id, label: k.label }),
      ),
    },
    {
      kind: "boolean",
      key: "cycleEnabled",
      label: "Enable cycle",
      description: "Connect final node's next reference to the cycle entry.",
    },
    {
      kind: "integer",
      key: "cycleEntryIndex",
      label: "Cycle entry index",
      description: "Zero-based index in [0, n - 1] targeted by the final node.",
      min: 0,
      max: CYCLE_REMOVAL_LIMITS.maxNodes - 1,
    },
  ],
  supportedPresets: [
    "linked-list-cycle-lasso",
    "linked-list-cycle-head",
    "linked-list-cycle-self-loop",
    "linked-list-cycle-linear",
    "linked-list-cycle-duplicates",
    "linked-list-circular",
    "random",
  ],
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  variants: CYCLE_REMOVAL_VARIANTS.map((v) => ({
    id: v.id,
    label: v.label,
    description: v.description,
  })),
  defaultVariant: "remove-cycle",
  limits: {
    minArrayLength: CYCLE_REMOVAL_LIMITS.minNodes,
    maxArrayLength: CYCLE_REMOVAL_LIMITS.maxNodes,
    maxTraceEvents: 14_000,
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
  complexity: CYCLE_REMOVAL_COMPLEXITY,
  metricKeys: [
    "nextReferenceReads",
    "referenceReads",
    "nextReferenceWrites",
    "referenceWrites",
    "tailAssignments",
    "pointerAssignments",
    "pointerMovements",
    "slowPointerMoves",
    "fastPointerMoves",
    "pointerComparisons",
    "nullChecks",
    "completedIterations",
    "nodeAllocations",
    "nodeReleases",
  ],
  sourceCode: [...CYCLE_REMOVAL_SOURCE_CODE],
  learning: CYCLE_REMOVAL_LEARNING_METADATA,
  createInitialState: (rawInput, seed = CYCLE_REMOVAL_LIMITS.defaultSeed) => {
    const parsed = cycleRemovalInputSchema.parse(rawInput)
    const base = createInitialArrayState(parsed.values)
    const circular = parsed.kind.startsWith("circular")
    return {
      ...base,
      linkedListState: createInitialLinkedListPointerAnalysisState({
        algorithmKind: "cycle-removal",
        values: parsed.values,
        kind: parsed.kind,
        operation: "remove-cycle",
        topologyPolicy: "cycle-removal",
        cycleEnabled: circular ? true : parsed.cycleEnabled,
        cycleEntryIndex: circular
          ? 0
          : parsed.cycleEnabled
            ? (parsed.cycleEntryIndex ??
              (parsed.values.length > 0
                ? Math.min(2, Math.max(0, parsed.values.length - 1))
                : null))
            : null,
        seed: parsed.seed ?? seed,
      }),
    }
  },
  execute: executeCycleRemoval,
  reduce: applyUniversalEvent,
}
