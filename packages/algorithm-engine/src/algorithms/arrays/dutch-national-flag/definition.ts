import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialDNFState } from "../../../structures/arrays/dnf-reducer"
import { dnfComplexity } from "./complexity"
import { executeDutchNationalFlag } from "./execute"
import { dnfLearning } from "./learning"
import { DNF_CLASSIC_VALUES } from "./presets"
import {
  DNF_INPUT_LIMITS,
  DNF_MODE_OPTIONS,
  DNF_VARIANT_OPTIONS,
  dnfInputSchema,
  type DNFInput,
} from "./schema"
import { dnfSourceCode } from "./source-code"

export const dutchNationalFlagAlgorithm: AlgorithmDefinition<
  DNFInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "dutch-national-flag",
  version: 1,
  name: "Dutch National Flag",
  category: "arrays",
  description:
    "Dijkstra's three-way in-place partitioning algorithm organizing elements into < pivot, = pivot, and > pivot regions in Θ(n) time and Θ(1) space.",
  difficulty: "intermediate",
  inputSchema: dnfInputSchema,
  defaultInput: {
    mode: "sort-three-values",
    variant: "canonical",
    values: [...DNF_CLASSIC_VALUES],
    pivot: 1,
  },
  inputFields: [
    {
      kind: "enum",
      key: "mode",
      label: "Mode",
      options: DNF_MODE_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "integer",
      key: "pivot",
      label: "Pivot",
      min: DNF_INPUT_LIMITS.minPivot,
      max: DNF_INPUT_LIMITS.maxPivot,
    },
    {
      kind: "array",
      key: "values",
      label: "Array A",
      minLength: DNF_INPUT_LIMITS.minArrayLength,
      maxLength: DNF_INPUT_LIMITS.maxArrayLength,
      minValue: DNF_INPUT_LIMITS.minValue,
      maxValue: DNF_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "dnf-classic",
    "dnf-mixed",
    "dnf-sorted",
    "dnf-reverse",
    "dnf-all-zero",
    "dnf-all-one",
    "dnf-all-two",
    "dnf-missing-equal",
    "dnf-mid-counterexample",
    "dnf-instability",
    "dnf-generalized-signed",
    "dnf-duplicate-heavy",
    "dnf-empty",
    "dnf-singleton-greater",
    "dnf-max-size",
  ],
  defaultVariant: "canonical",
  variants: DNF_VARIANT_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: DNF_INPUT_LIMITS.minArrayLength,
    maxArrayLength: DNF_INPUT_LIMITS.maxArrayLength,
    maxGraphNodes: 0,
    maxGraphEdges: 0,
    maxMatrixRows: 0,
    maxMatrixCols: 0,
    maxTraceEvents: 10000,
    maxTraceMemoryBytes: 8 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "dutch-national-flag",
  supportedRenderers: ["dutch-national-flag", "array-bars", "array-memory"],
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
    "iterations",
    "physicalSwaps",
    "skippedSelfSwaps",
    "swaps",
    "skippedSwaps",
    "reads",
    "classificationReads",
    "swapReads",
    "writes",
    "comparisons",
    "lessComparisons",
    "pointerComparisons",
    "loopEvaluations",
    "pointerMovements",
    "lowIncrements",
    "midIncrements",
    "highDecrements",
  ],
  createInitialState(input, _seed, variant) {
    const parsed = dnfInputSchema.safeParse(input)
    const fallback = this.defaultInput
    const effective = parsed.success ? parsed.data : fallback
    const effectiveMode =
      variant === "sort-three-values" || variant === "partition-around-pivot"
        ? variant
        : effective.mode
    const effectiveVariant =
      (variant === "counting-overwrite" || variant === "stable-buckets")
        ? variant
        : effective.variant
    const resolvedVariant =
      effectiveMode === "partition-around-pivot" && effectiveVariant === "counting-overwrite"
        ? "canonical"
        : effectiveVariant
    const resolvedPivot =
      effectiveMode === "sort-three-values" ? 1 : effective.pivot

    const dnfState = createInitialDNFState({
      mode: effectiveMode,
      variant: resolvedVariant,
      values: effective.values,
      pivot: resolvedPivot,
    })

    const base = createInitialArrayState(
      effective.values,
      `Initialized Dutch National Flag (${effectiveMode}, pivot = ${resolvedPivot})`,
      resolvedVariant,
    )
    base.dnfState = dnfState
    base.variables = {
      mode: {
        name: "mode",
        value: effectiveMode,
        valueType: "string",
        scope: "dutch-national-flag",
        changedAtStep: -1,
      },
      variant: {
        name: "variant",
        value: resolvedVariant,
        valueType: "string",
        scope: "dutch-national-flag",
        changedAtStep: -1,
      },
      pivot: {
        name: "pivot",
        value: resolvedPivot,
        valueType: "number",
        scope: "dutch-national-flag",
        changedAtStep: -1,
      },
      low: {
        name: "low",
        value: 0,
        valueType: "number",
        scope: "dutch-national-flag",
        changedAtStep: -1,
      },
      mid: {
        name: "mid",
        value: 0,
        valueType: "number",
        scope: "dutch-national-flag",
        changedAtStep: -1,
      },
      high: {
        name: "high",
        value: effective.values.length - 1,
        valueType: "number",
        scope: "dutch-national-flag",
        changedAtStep: -1,
      },
    }
    return base
  },
  execute(input, context, variant) {
    return executeDutchNationalFlag(input, context, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: dnfComplexity,
  sourceCode: dnfSourceCode,
  learning: dnfLearning,
}
