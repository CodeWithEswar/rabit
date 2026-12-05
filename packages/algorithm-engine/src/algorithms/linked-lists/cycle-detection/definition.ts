import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialLinkedListPointerAnalysisState } from "../../../structures/linked-list/reducer"
import { LINKED_LIST_KINDS } from "../linked-list-traversal/schema"
import { CYCLE_DETECTION_COMPLEXITY } from "./complexity"
import { executeLinkedListCycleDetection } from "./execute"
import { CYCLE_DETECTION_LEARNING_METADATA } from "./learning"
import { CYCLE_DETECTION_CLASSIC_VALUES } from "./presets"
import {
  CYCLE_DETECTION_ANALYSIS_MODES,
  CYCLE_DETECTION_LIMITS,
  CYCLE_DETECTION_STRATEGIES,
  cycleDetectionInputSchema,
  normalizeCycleDetectionAnalysisMode,
  normalizeCycleDetectionStrategy,
  type CycleDetectionInput,
} from "./schema"
import { CYCLE_DETECTION_SOURCE_CODE } from "./source-code"

export const cycleDetectionAlgorithm: AlgorithmDefinition<
  CycleDetectionInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "cycle-detection",
  version: 1,
  name: "Floyd's Cycle Detection",
  category: "linked-lists",
  description:
    "Detect cycles using Floyd's 1×/2× Tortoise & Hare pointers, compute meeting point, cycle entry, prefix length μ, and cycle length λ in Θ(1) space, and contrast against a Visited Map.",
  difficulty: "intermediate",
  inputSchema: cycleDetectionInputSchema,
  defaultInput: {
    values: [...CYCLE_DETECTION_CLASSIC_VALUES],
    kind: "singly",
    strategy: "floyd",
    analysisMode: "complete",
    cycleEnabled: true,
    cycleEntryIndex: CYCLE_DETECTION_LIMITS.defaultCycleEntryIndex,
    seed: CYCLE_DETECTION_LIMITS.defaultSeed,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Node values",
      description:
        "Comma-separated signed integers in [-999999, 999999] (0 to 128 nodes).",
      minLength: CYCLE_DETECTION_LIMITS.minNodes,
      maxLength: CYCLE_DETECTION_LIMITS.maxNodes,
      minValue: CYCLE_DETECTION_LIMITS.minValue,
      maxValue: CYCLE_DETECTION_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "kind",
      label: "List type",
      description: "Forward-reference list structure.",
      options: LINKED_LIST_KINDS.map((k) => ({ value: k.id, label: k.label })),
    },
    {
      kind: "enum",
      key: "analysisMode",
      label: "Analysis mode",
      description: "Choose detection only, entry discovery, or complete analysis.",
      options: CYCLE_DETECTION_ANALYSIS_MODES.map((m) => ({
        value: m.id,
        label: m.label,
      })),
    },
    {
      kind: "boolean",
      key: "cycleEnabled",
      label: "Enable cycle",
      description: "Connect final node's next link back to the chosen cycle entry.",
    },
    {
      kind: "integer",
      key: "cycleEntryIndex",
      label: "Cycle entry index",
      description: "Zero-based index in [0, n - 1] targeted by the final node.",
      min: 0,
      max: CYCLE_DETECTION_LIMITS.maxNodes - 1,
    },
  ],
  supportedPresets: [
    "linked-list-cycle-lasso",
    "linked-list-cycle-head",
    "linked-list-cycle-self-loop",
    "linked-list-cycle-linear",
    "linked-list-cycle-long-prefix",
    "linked-list-cycle-short-prefix",
    "linked-list-cycle-duplicates",
    "linked-list-circular",
    "random",
  ],
  rendererId: "linked-list",
  supportedRenderers: ["linked-list", "memory"],
  variants: CYCLE_DETECTION_STRATEGIES.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
  })),
  defaultVariant: "floyd",
  limits: {
    minArrayLength: CYCLE_DETECTION_LIMITS.minNodes,
    maxArrayLength: CYCLE_DETECTION_LIMITS.maxNodes,
    maxTraceEvents: 12_000,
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
  complexity: CYCLE_DETECTION_COMPLEXITY,
  metricKeys: [
    "nextReferenceReads",
    "referenceReads",
    "pointerAssignments",
    "pointerMovements",
    "slowPointerMoves",
    "fastPointerMoves",
    "pointerComparisons",
    "comparisons",
    "nullChecks",
    "completedIterations",
    "mapLookups",
    "mapWrites",
    "maxVisitedMapSize",
    "referenceWrites",
    "nodeAllocations",
    "nodeReleases",
  ],
  sourceCode: [...CYCLE_DETECTION_SOURCE_CODE],
  learning: CYCLE_DETECTION_LEARNING_METADATA,
  createInitialState: (rawInput, seed = CYCLE_DETECTION_LIMITS.defaultSeed, variant) => {
    const parsed = cycleDetectionInputSchema.parse(rawInput)
    const base = createInitialArrayState(parsed.values)
    const strategy = normalizeCycleDetectionStrategy(parsed.strategy ?? variant)
    const analysisMode = normalizeCycleDetectionAnalysisMode(parsed.analysisMode)
    const circular = parsed.kind.startsWith("circular")
    return {
      ...base,
      linkedListState: createInitialLinkedListPointerAnalysisState({
        algorithmKind: "cycle-detection",
        values: parsed.values,
        kind: parsed.kind,
        operation: strategy,
        topologyPolicy: "allow-cyclic-forward",
        cycleEnabled: circular ? true : parsed.cycleEnabled,
        cycleEntryIndex: circular
          ? 0
          : parsed.cycleEnabled
            ? (parsed.cycleEntryIndex ??
              (parsed.values.length > 0
                ? Math.min(2, Math.max(0, parsed.values.length - 1))
                : null))
            : null,
        analysisMode,
        seed: parsed.seed ?? seed,
      }),
    }
  },
  execute: executeLinkedListCycleDetection,
  reduce: applyUniversalEvent,
}
