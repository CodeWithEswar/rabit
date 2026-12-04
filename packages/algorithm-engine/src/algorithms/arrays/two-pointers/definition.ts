import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialTwoPointersState } from "../../../structures/arrays/two-pointers-reducer"
import { twoPointersComplexity } from "./complexity"
import { executeTwoPointers } from "./execute"
import { twoPointersLearning } from "./learning"
import {
  TWO_POINTERS_CLASSIC_TARGET,
  TWO_POINTERS_CLASSIC_VALUES,
} from "./presets"
import {
  TWO_POINTER_MODE_OPTIONS,
  TWO_POINTERS_INPUT_LIMITS,
  normalizeTwoPointerMode,
  twoPointersInputSchema,
  type TwoPointersInput,
} from "./schema"
import { twoPointersSourceCode } from "./source-code"

export const twoPointersAlgorithm: AlgorithmDefinition<
  TwoPointersInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "two-pointers",
  version: 1,
  name: "Two Pointers",
  category: "arrays",
  description:
    "Opposite-direction convergence, same-direction compaction, sorted pair/3Sum search, dual-array merges, container/rainwater optimization, and Floyd cycle detection in monotonic linear time.",
  difficulty: "intermediate",
  inputSchema: twoPointersInputSchema,
  defaultInput: {
    mode: "pair-sum",
    values: [...TWO_POINTERS_CLASSIC_VALUES],
    arrayB: [2, 4, 6, 8],
    target: TWO_POINTERS_CLASSIC_TARGET,
    removeTargetValue: 3,
    textInput: "A man, a plan, a canal: Panama",
    palindromeNormalize: true,
    sortAndSearch: false,
    findAllMatches: false,
    uniqueTriplets: true,
    allowSelfPair: false,
    reversalStrategy: "iterative",
    mergeDirection: "forward",
    intersectionMode: "unique",
    nextIndices: [1, 2, 3, 4, 5, 2],
    cycleStartIndex: 0,
  },
  inputFields: [
    {
      kind: "enum",
      key: "mode",
      label: "Algorithm Mode",
      options: TWO_POINTER_MODE_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "array",
      key: "values",
      label: "Primary Array A",
      minLength: TWO_POINTERS_INPUT_LIMITS.minArrayLength,
      maxLength: TWO_POINTERS_INPUT_LIMITS.maxArrayLength,
      minValue: TWO_POINTERS_INPUT_LIMITS.minValue,
      maxValue: TWO_POINTERS_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "target",
      label: "Target Sum",
      min: TWO_POINTERS_INPUT_LIMITS.minTarget,
      max: TWO_POINTERS_INPUT_LIMITS.maxTarget,
    },
    {
      kind: "integer",
      key: "removeTargetValue",
      label: "Removal Value",
      min: TWO_POINTERS_INPUT_LIMITS.minValue,
      max: TWO_POINTERS_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "tp-pair-classic",
    "tp-pair-movement",
    "tp-pair-missing",
    "tp-pair-duplicate",
    "tp-triplet-classic",
    "tp-triplet-zeroes",
    "tp-reversal",
    "tp-palindrome",
    "tp-dedup",
    "tp-remove-element",
    "tp-move-zeroes",
    "tp-merge",
    "tp-intersection",
    "tp-squares",
    "tp-container",
    "tp-rain-water",
    "tp-cycle",
    "tp-acyclic",
    "tp-self-loop",
    "tp-empty",
    "tp-singleton",
  ],
  defaultVariant: "pair-sum",
  variants: TWO_POINTER_MODE_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: TWO_POINTERS_INPUT_LIMITS.minArrayLength,
    maxArrayLength: TWO_POINTERS_INPUT_LIMITS.maxArrayLength,
    maxGraphNodes: TWO_POINTERS_INPUT_LIMITS.maxCycleNodes,
    maxGraphEdges: TWO_POINTERS_INPUT_LIMITS.maxCycleNodes,
    maxMatrixRows: 0,
    maxMatrixCols: 0,
    maxTraceEvents: 10000,
    maxTraceMemoryBytes: 8 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "two-pointers",
  supportedRenderers: ["two-pointers", "array-memory", "array-bars"],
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
    "reads",
    "writes",
    "comparisons",
    "swaps",
    "pointerMovements",
    "additions",
    "subtractions",
    "multiplications",
    "successorReads",
    "duplicateSkips",
    "bestUpdates",
    "eliminatedElements",
    "outputWrites",
    "matchesFound",
    "earlyExit",
  ],
  createInitialState(input, _seed, variant) {
    const parsed = twoPointersInputSchema.safeParse(input)
    const fallback = this.defaultInput
    const effective = parsed.success ? parsed.data : fallback
    const rawMode =
      input && typeof input === "object" && "mode" in input
        ? (input as { mode?: string }).mode
        : undefined
    const explicitVariant =
      variant &&
      variant !== "default" &&
      (variant !== "pair-sum" || rawMode === undefined)
        ? normalizeTwoPointerMode(variant)
        : undefined
    const mode = explicitVariant ?? effective.mode
    const tpState = createInitialTwoPointersState({
      mode,
      values: effective.values,
      arrayB: effective.arrayB,
      textInput: effective.textInput,
      nextIndices: effective.nextIndices,
      cycleStartIndex: effective.cycleStartIndex,
      target: effective.target,
      removeTargetValue: effective.removeTargetValue,
      mergeDirection: effective.mergeDirection,
      intersectionMode: effective.intersectionMode,
      reversalStrategy: effective.reversalStrategy,
      palindromeNormalize: effective.palindromeNormalize,
      findAllMatches: effective.findAllMatches,
      uniqueTriplets: effective.uniqueTriplets,
    })

    const base = createInitialArrayState(
      tpState.values,
      `Initialized Two Pointers (${mode})`,
      mode,
    )
    base.twoPointersState = tpState
    base.variables = {
      mode: {
        name: "mode",
        value: mode,
        valueType: "string",
        scope: "two-pointers",
        changedAtStep: -1,
      },
      target: {
        name: "target",
        value: effective.target,
        valueType: "number",
        scope: "two-pointers",
        changedAtStep: -1,
      },
    }
    return base
  },
  execute(input, context, variant) {
    return executeTwoPointers(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: twoPointersComplexity,
  sourceCode: twoPointersSourceCode,
  learning: twoPointersLearning,
}
