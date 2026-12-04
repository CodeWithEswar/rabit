import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialSlidingWindowState } from "../../../structures/arrays/sliding-window-reducer"
import { slidingWindowComplexity } from "./complexity"
import { executeSlidingWindow } from "./execute"
import { slidingWindowLearning } from "./learning"
import {
  SLIDING_WINDOW_CLASSIC_K,
  SLIDING_WINDOW_CLASSIC_VALUES,
} from "./presets"
import {
  SLIDING_WINDOW_INPUT_LIMITS,
  SLIDING_WINDOW_MODE_OPTIONS,
  normalizeSlidingWindowMode,
  normalizeSlidingWindowVariant,
  slidingWindowInputSchema,
  type SlidingWindowInput,
} from "./schema"
import { slidingWindowSourceCode } from "./source-code"

export const slidingWindowAlgorithm: AlgorithmDefinition<
  SlidingWindowInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "sliding-window",
  version: 1,
  name: "Sliding Window",
  category: "arrays",
  description:
    "Fixed-size rolling windows, variable contraction windows, frequency-map pattern/substring solvers, and bounded circular monotonic deque extrema.",
  difficulty: "intermediate",
  inputSchema: slidingWindowInputSchema,
  defaultInput: {
    mode: "maximum-fixed-sum",
    variant: "canonical",
    values: [...SLIDING_WINDOW_CLASSIC_VALUES],
    windowSize: SLIDING_WINDOW_CLASSIC_K,
    targetSum: 7,
    distinctLimit: 2,
    budgetK: 2,
    textInput: "abcabcbb",
    patternInput: "abc",
    normalizeCase: false,
    nullDisplayAsZero: false,
  },
  inputFields: [
    {
      kind: "enum",
      key: "mode",
      label: "Problem",
      options: SLIDING_WINDOW_MODE_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "array",
      key: "values",
      label: "Array A",
      minLength: SLIDING_WINDOW_INPUT_LIMITS.minArrayLength,
      maxLength: SLIDING_WINDOW_INPUT_LIMITS.maxArrayLength,
      minValue: SLIDING_WINDOW_INPUT_LIMITS.minValue,
      maxValue: SLIDING_WINDOW_INPUT_LIMITS.maxValue,
    },
    {
      kind: "integer",
      key: "windowSize",
      label: "Window size K",
      min: 1,
      max: SLIDING_WINDOW_INPUT_LIMITS.maxArrayLength,
    },
    {
      kind: "integer",
      key: "targetSum",
      label: "Target sum",
      min: SLIDING_WINDOW_INPUT_LIMITS.minPositiveTarget,
      max: SLIDING_WINDOW_INPUT_LIMITS.maxTargetSum,
    },
  ],
  supportedPresets: [
    "sw-fixed-classic",
    "sw-fixed-negative",
    "sw-min-fixed",
    "sw-max-average",
    "sw-first-negative",
    "sw-distinct-count",
    "sw-consecutive-ones",
    "sw-unique-substring",
    "sw-unique-abba",
    "sw-at-most-k",
    "sw-exactly-k",
    "sw-min-subarray",
    "sw-permutation",
    "sw-anagrams",
    "sw-min-window",
    "sw-char-replacement",
    "sw-sliding-max",
    "sw-sliding-min",
  ],
  defaultVariant: "maximum-fixed-sum",
  variants: SLIDING_WINDOW_MODE_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: SLIDING_WINDOW_INPUT_LIMITS.minArrayLength,
    maxArrayLength: SLIDING_WINDOW_INPUT_LIMITS.maxArrayLength,
    maxGraphNodes: 0,
    maxGraphEdges: 0,
    maxMatrixRows: 0,
    maxMatrixCols: 0,
    maxTraceEvents: 10000,
    maxTraceMemoryBytes: 8 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "sliding-window",
  supportedRenderers: ["sliding-window", "array-memory", "array-bars"],
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: false,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  metricKeys: [
    "reads",
    "additions",
    "subtractions",
    "divisions",
    "comparisons",
    "bestUpdates",
    "outputWrites",
  ],
  createInitialState(input, _seed, variant) {
    const parsed = slidingWindowInputSchema.safeParse(input)
    const fallback = this.defaultInput
    const effective = parsed.success ? parsed.data : fallback
    const rawMode =
      input && typeof input === "object" && "mode" in input
        ? (input as { mode?: string }).mode
        : undefined
    const isSubVar =
      variant === "frequency-contraction" ||
      variant === "last-seen-jump" ||
      variant === "exact-frequency" ||
      variant === "historical-max"
    const mode =
      variant &&
      variant !== "default" &&
      !isSubVar &&
      (variant !== "maximum-fixed-sum" || rawMode === undefined)
        ? normalizeSlidingWindowMode(variant)
        : effective.mode
    const effVariant = isSubVar
      ? normalizeSlidingWindowVariant(variant, mode)
      : normalizeSlidingWindowVariant(effective.variant, mode)

    const swState = createInitialSlidingWindowState({
      mode,
      variant: effVariant,
      values: effective.values,
      textInput: effective.textInput,
      patternInput: effective.patternInput,
      windowSize: effective.windowSize,
      targetSum: effective.targetSum,
      distinctLimit: effective.distinctLimit,
      budgetK: effective.budgetK,
    })

    const base = createInitialArrayState(
      swState.values,
      `Initialized Sliding Window (${mode})`,
      mode,
    )
    base.slidingWindowState = swState
    base.variables = {
      mode: {
        name: "mode",
        value: mode,
        valueType: "string",
        scope: "sliding-window",
        changedAtStep: -1,
      },
      windowSize: {
        name: "windowSize",
        value: effective.windowSize,
        valueType: "number",
        scope: "sliding-window",
        changedAtStep: -1,
      },
    }
    return base
  },
  execute(input, context, variant) {
    return executeSlidingWindow(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: slidingWindowComplexity,
  sourceCode: slidingWindowSourceCode,
  learning: slidingWindowLearning,
}
