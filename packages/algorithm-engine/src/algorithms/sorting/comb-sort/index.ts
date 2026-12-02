import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialCombState } from "../../../structures/gap/comb-reducer"
import { COMB_SORT_COMPLEXITY } from "./complexity"
import { executeCombSort, resolveEffectiveShrinkFactor } from "./execute"
import { COMB_SHRINK_PRESETS } from "./gap-sequence"
import { COMB_SORT_LEARNING_METADATA } from "./learning"
import { COMB_SORT_INPUT_LIMITS, combSortInputSchema, type CombSortInput } from "./schema"
import { getCombSortSourceCode } from "./source-code"

export {
  COMB_SORT_INPUT_LIMITS,
  combSortInputSchema,
  type CombSortInput,
} from "./schema"
export {
  COMB_SHRINK_PRESETS,
  calculateNextCombGap,
  computeCombSortedComparisons,
  computePlannedCombGaps,
  parseShrinkFactorVariant,
  validateShrinkFactor,
} from "./gap-sequence"
export { combSort, type CombSortElement } from "./invariants"
export { COMB_SORT_COMPLEXITY } from "./complexity"
export {
  COMB_SORT_LEARNING_METADATA,
  COMB_SORT_PRACTICE_QUESTIONS,
  type CombSortPracticeQuestion,
} from "./learning"
export { getCombSortSourceCode } from "./source-code"
export { executeCombSort, resolveEffectiveShrinkFactor } from "./execute"

export const combSortAlgorithm: AlgorithmDefinition<
  CombSortInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "comb-sort",
  version: 1,
  name: "Comb Sort",
  category: "sorting",
  description:
    "Dynamic shrinking-gap exchange sort reducing comparison distance by a configurable shrink factor (default 1.3) until gap-1 convergence.",
  difficulty: "intermediate",
  inputSchema: combSortInputSchema,
  defaultInput: {
    values: [8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10],
    shrinkFactor: COMB_SORT_INPUT_LIMITS.defaultShrinkFactor,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array elements",
      description:
        "Comma-separated signed integers within [-999999, 999999] (supports empty, singleton, duplicates, and up to 128 elements).",
      minLength: COMB_SORT_INPUT_LIMITS.minArrayLength,
      maxLength: COMB_SORT_INPUT_LIMITS.maxArrayLength,
      minValue: COMB_SORT_INPUT_LIMITS.minValue,
      maxValue: COMB_SORT_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "comb-guided",
    "random",
    "ascending",
    "descending",
    "nearly-sorted",
    "all-equal",
    "high-duplicates",
    "mixed-signed",
    "smallest-last",
    "largest-first",
    "alternating",
    "comb-instability",
    "empty-input",
    "single-element",
  ],
  rendererId: "comb-pipeline",
  supportedRenderers: [
    "comb-pipeline",
    "gap-bridge",
    "array-bars",
    "array-cells",
    "pass-matrix",
    "memory",
  ],
  metricKeys: [
    "comparisons",
    "swaps",
    "writes",
    "reads",
    "completedPasses",
    "gapReductions",
    "distinctExecutedGaps",
    "gapOnePasses",
    "adjacentSwaps",
    "nonAdjacentSwaps",
    "totalSwapDistance",
    "maxExecutedGap",
  ],
  defaultVariant: "shrink-1.3",
  variants: COMB_SHRINK_PRESETS.map((preset) => ({
    id: preset.id,
    label: `Shrink ${preset.label}`,
    description: preset.note,
  })),
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
  },
  createInitialState(input, _seed, variant) {
    const shrinkFactor = resolveEffectiveShrinkFactor(input.shrinkFactor, variant)
    const state = createInitialArrayState(
      input.values,
      `Ready for Comb Sort (shrinkFactor = ${shrinkFactor}).`,
      variant,
    )
    state.combState = createInitialCombState(input.values, shrinkFactor)
    state.variables = {
      shrinkFactor: {
        name: "shrinkFactor",
        value: shrinkFactor,
        valueType: "number",
        scope: "comb",
      },
      gap: {
        name: "gap",
        value: input.values.length,
        valueType: "number",
        scope: "comb",
      },
    }
    return state
  },
  execute: executeCombSort,
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: COMB_SORT_COMPLEXITY,
  sourceCode: getCombSortSourceCode(),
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
  learning: COMB_SORT_LEARNING_METADATA,
}
