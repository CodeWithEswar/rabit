import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialCocktailState } from "../../../structures/bidirectional/cocktail-reducer"
import { COCKTAIL_SORT_COMPLEXITY } from "./complexity"
import { executeCocktailShakerSort } from "./execute"
import { COCKTAIL_SORT_LEARNING_METADATA } from "./learning"
import { cocktailSortInputSchema, COCKTAIL_SORT_INPUT_LIMITS, type CocktailSortInput } from "./schema"
import { getCocktailSortSourceCode } from "./source-code"

export {
  COCKTAIL_SORT_INPUT_LIMITS,
  cocktailSortInputSchema,
  type CocktailSortInput,
} from "./schema"
export {
  cocktailShakerSort,
  verifyCocktailStability,
  type CocktailSortElement,
} from "./invariants"
export {
  COCKTAIL_SORT_COMPLEXITY,
  computeTheoreticalCocktailMetrics,
  type CocktailTheoreticalMetrics,
} from "./complexity"
export {
  COCKTAIL_SORT_LEARNING_METADATA,
  COCKTAIL_SORT_PRACTICE_QUESTIONS,
  type CocktailPracticeQuestion,
} from "./learning"
export { getCocktailSortSourceCode } from "./source-code"
export { executeCocktailShakerSort } from "./execute"

export const cocktailShakerSortAlgorithm: AlgorithmDefinition<
  CocktailSortInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "cocktail-shaker-sort",
  version: 1,
  name: "Cocktail Shaker Sort",
  category: "sorting",
  description:
    "Bidirectional adjacent-exchange sort alternating forward and backward sweeps across shrinking dual inclusive boundaries.",
  difficulty: "beginner",
  inputSchema: cocktailSortInputSchema,
  defaultInput: {
    values: [5, 1, 4, 2, 8],
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array elements",
      description:
        "Comma-separated signed integers within [-999999, 999999] (supports empty, singleton, duplicates, turtles, and up to 128 elements).",
      minLength: COCKTAIL_SORT_INPUT_LIMITS.minArrayLength,
      maxLength: COCKTAIL_SORT_INPUT_LIMITS.maxArrayLength,
      minValue: COCKTAIL_SORT_INPUT_LIMITS.minValue,
      maxValue: COCKTAIL_SORT_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "cocktail-guided",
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
    "single-inversion",
    "empty-input",
    "single-element",
  ],
  rendererId: "cocktail-pipeline",
  supportedRenderers: [
    "cocktail-pipeline",
    "bidirectional-traversal",
    "sweep-matrix",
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
    "forwardSweeps",
    "backwardSweeps",
    "completedSweeps",
    "completedCycles",
    "directionReversals",
    "boundaryMovements",
    "settledElements",
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
  },
  createInitialState(input) {
    const state = createInitialArrayState(
      input.values,
      "Ready for Cocktail Shaker Sort (bidirectional adjacent exchange).",
    )
    state.cocktailState = createInitialCocktailState(input.values)
    state.totalPossiblePasses = Math.max(0, input.values.length - 1)
    state.variables = {
      left: {
        name: "left",
        value: 0,
        valueType: "number",
        scope: "cocktail",
      },
      right: {
        name: "right",
        value: Math.max(0, input.values.length - 1),
        valueType: "number",
        scope: "cocktail",
      },
    }
    return state
  },
  execute: executeCocktailShakerSort,
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: COCKTAIL_SORT_COMPLEXITY,
  sourceCode: getCocktailSortSourceCode(),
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
  learning: COCKTAIL_SORT_LEARNING_METADATA,
}
