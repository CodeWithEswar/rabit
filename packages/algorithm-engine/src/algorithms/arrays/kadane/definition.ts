import type {
  AlgorithmDefinition,
  ComplexityDefinition,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialKadaneState } from "../../../structures/arrays/kadane-reducer"
import { executeKadane } from "./execute"
import { kadaneLearning } from "./learning"
import { KADANE_CLASSIC_VALUES } from "./presets"
import {
  KADANE_INPUT_LIMITS,
  KADANE_MODE_OPTIONS,
  kadaneInputSchema,
  type KadaneInput,
} from "./schema"
import { kadaneSourceCode } from "./source-code"

export const kadaneComplexity: ComplexityDefinition = {
  bestTime: "Θ(n)",
  averageTime: "Θ(n)",
  worstTime: "Θ(n)",
  auxiliarySpace: "Θ(1) space-optimized / circular / prefix-min · Θ(n) DP table · Θ(log n) D&C",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: true,
  recursive: false,
  strategy: "Dynamic Programming & Greedy Prefix Elimination",
  comparisonModel: "comparison",
  assumptions: [
    "Subarray optimality satisfies dp[i] = max(A[i], dp[i - 1] + A[i]) for arbitrary signed integers.",
    "Nonempty mode initializes running optimum from A[0] (never 0) and preserves earliest-start, earliest-end ties.",
    "Circular mode fuses totalSum, linear maximum M, and excluded minimum m in one scan, rejecting empty complements.",
    "Space-optimized kernel maintains five scalar variables without retaining historical trace arrays.",
  ],
  explanation:
    "Kadane's Algorithm collapses subarray search from Θ(n²) or Θ(n³) enumeration to Θ(n) time by dropping any prefix whose running sum becomes strictly harmful.",
}

export const kadaneAlgorithm: AlgorithmDefinition<
  KadaneInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "kadane",
  version: 1,
  name: "Kadane's Algorithm",
  category: "arrays",
  description:
    "Dynamic programming and greedy prefix-elimination solver for maximum, minimum, DP-table, and circular maximum contiguous subarrays.",
  difficulty: "intermediate",
  inputSchema: kadaneInputSchema,
  defaultInput: {
    mode: "maximum-subarray",
    variant: "space-optimized",
    subarrayPolicy: "nonempty",
    values: [...KADANE_CLASSIC_VALUES],
  },
  inputFields: [
    {
      kind: "enum",
      key: "mode",
      label: "Problem",
      options: KADANE_MODE_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "array",
      key: "values",
      label: "Array A",
      minLength: KADANE_INPUT_LIMITS.minArrayLength,
      maxLength: KADANE_INPUT_LIMITS.maxArrayLength,
      minValue: KADANE_INPUT_LIMITS.minValue,
      maxValue: KADANE_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "kadane-classic",
    "kadane-all-negative",
    "kadane-all-positive",
    "kadane-mixed",
    "kadane-equal-ties",
    "kadane-zero-prefix",
    "kadane-all-zero",
    "kadane-singleton",
    "kadane-empty",
    "kadane-minimum",
    "kadane-circular-classic",
    "kadane-circular-complement",
    "kadane-circular-ties",
    "kadane-circular-negative",
    "kadane-circular-singleton",
    "kadane-max-size",
  ],
  defaultVariant: "maximum-subarray",
  variants: KADANE_MODE_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: KADANE_INPUT_LIMITS.minArrayLength,
    maxArrayLength: KADANE_INPUT_LIMITS.maxArrayLength,
    maxGraphNodes: 0,
    maxGraphEdges: 0,
    maxMatrixRows: 0,
    maxMatrixCols: 0,
    maxTraceEvents: 10000,
    maxTraceMemoryBytes: 8 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "kadane",
  supportedRenderers: ["kadane", "array-bars", "array-memory"],
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: true,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  metricKeys: [
    "reads",
    "additions",
    "subtractions",
    "transitionComparisons",
    "globalBestComparisons",
    "restartDecisions",
    "extensionDecisions",
    "bestUpdates",
    "dpWrites",
    "startTableWrites",
    "circularEligibilityChecks",
    "finalCandidateComparisons",
    "recursiveCalls",
    "maxRecursionDepth",
  ],
  createInitialState(input, _seed, variant) {
    const parsed = kadaneInputSchema.safeParse(input)
    const fallback = this.defaultInput
    const effective = parsed.success ? parsed.data : fallback
    const rawMode =
      input && typeof input === "object" && "mode" in input
        ? (input as { mode?: string }).mode
        : undefined
    const effectiveMode =
      variant === "minimum-subarray" ||
      variant === "maximum-circular-subarray" ||
      (variant === "maximum-subarray" && rawMode === undefined)
        ? variant
        : effective.mode
    const effectiveVariant =
      variant === "dp-table" ||
      variant === "prefix-minimum" ||
      variant === "divide-and-conquer" ||
      variant === "quadratic-brute-force" ||
      variant === "cubic-brute-force" ||
      variant === "space-optimized"
        ? variant
        : effective.variant

    const kdState = createInitialKadaneState({
      mode: effectiveMode,
      variant: effectiveVariant,
      subarrayPolicy:
        effectiveMode === "maximum-circular-subarray"
          ? "nonempty"
          : effective.subarrayPolicy,
      values: effective.values,
    })

    const base = createInitialArrayState(
      kdState.values,
      `Initialized Kadane's Algorithm (${effectiveMode})`,
      effectiveMode,
    )
    base.kadaneState = kdState
    base.variables = {
      mode: {
        name: "mode",
        value: effectiveMode,
        valueType: "string",
        scope: "kadane",
        changedAtStep: -1,
      },
      variant: {
        name: "variant",
        value: effectiveVariant,
        valueType: "string",
        scope: "kadane",
        changedAtStep: -1,
      },
      policy: {
        name: "subarrayPolicy",
        value: kdState.subarrayPolicy,
        valueType: "string",
        scope: "kadane",
        changedAtStep: -1,
      },
    }
    return base
  },
  execute(input, context, variant) {
    return executeKadane(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: kadaneComplexity,
  sourceCode: kadaneSourceCode,
  learning: kadaneLearning,
}
