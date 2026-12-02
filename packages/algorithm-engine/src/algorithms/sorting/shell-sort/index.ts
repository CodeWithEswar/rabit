import { z } from "zod"
import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { createInitialArrayState } from "../../../core/state-reducer"
import { createInitialShellState } from "../../../structures/shell/shell-reducer"
import { SHELL_SORT_INPUT_LIMITS } from "./schema"

export {
  SHELL_SORT_INPUT_LIMITS,
  shellSortInputSchema,
  type ShellSortInput,
} from "./schema"
export {
  CIURA_GAPS,
  GAP_STRATEGY_INFO,
  ciuraGaps,
  generateGapSequence,
  hibbardGaps,
  knuthGaps,
  normalizeGapStrategy,
  shellGaps,
  type GapStrategyInfo,
} from "./gap-sequences"
export {
  parseCustomGapSequence,
  validateGapSequence,
  type GapValidationResult,
} from "./gap-validation"
export {
  buildGapGroupStates,
  getGapConnectionEdges,
  getGapGroups,
  isIndicesSorted,
  type GapConnectionEdge,
} from "./gap-groups"
export {
  shellSort,
  verifyGapSortedInvariant,
  type GapSortedVerificationResult,
} from "./invariants"
export { SHELL_SORT_COMPLEXITY } from "./complexity"
export {
  SHELL_SORT_LEARNING_METADATA,
  SHELL_SORT_PRACTICE_QUESTIONS,
  type ShellSortPracticeQuestion,
} from "./learning"
export { getShellSortSourceCode } from "./source-code"
export { executeShellSort } from "./execute"

import { SHELL_SORT_COMPLEXITY } from "./complexity"
import { executeShellSort } from "./execute"
import { normalizeGapStrategy } from "./gap-sequences"
import { SHELL_SORT_LEARNING_METADATA } from "./learning"
import { shellSortInputSchema, type ShellSortInput } from "./schema"
import { getShellSortSourceCode } from "./source-code"

export const shellSortAlgorithm: AlgorithmDefinition<
  ShellSortInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "shell-sort",
  version: 1,
  name: "Shell Sort",
  category: "sorting",
  description:
    "Generalizes Insertion Sort using decreasing gap sequences h_1 > h_2 > ... > 1 to eliminate long-range inversions across interleaved remainder subarrays.",
  difficulty: "intermediate",
  inputSchema: shellSortInputSchema,
  defaultInput: {
    values: [8, 3, 7, 1, 5, 6, 4, 2],
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array elements",
      description:
        "Comma-separated signed integers within [-999999, 999999] (supports empty, singleton, duplicates, and up to 128 elements).",
      minLength: SHELL_SORT_INPUT_LIMITS.minArrayLength,
      maxLength: SHELL_SORT_INPUT_LIMITS.maxArrayLength,
      minValue: SHELL_SORT_INPUT_LIMITS.minValue,
      maxValue: SHELL_SORT_INPUT_LIMITS.maxValue,
    },
  ],
  supportedPresets: [
    "shell-guided",
    "random",
    "nearly-sorted",
    "single-inversion",
    "descending",
    "ascending",
    "duplicate-stability",
    "all-equal",
    "mixed-signed",
    "single-element",
    "empty-input",
  ],
  rendererId: "shell-pipeline",
  supportedRenderers: [
    "shell-pipeline",
    "gap-connections",
    "interleaved-groups",
    "array-bars",
    "array-cells",
    "pass-matrix",
    "insertion-history",
    "memory",
  ],
  metricKeys: [
    "comparisons",
    "shifts",
    "insertions",
    "writes",
    "reads",
    "completedGapPasses",
    "totalShiftDistance",
    "maxShiftDistance",
    "swaps",
  ],
  defaultVariant: "shell",
  variants: [
    {
      id: "shell",
      label: "Shell — Halving",
      description: "Donald Shell's n/2 halving sequence (floor(n/2), ..., 1).",
    },
    {
      id: "knuth",
      label: "Knuth — 3h + 1",
      description: "Knuth's recurrence (..., 40, 13, 4, 1) avoiding even-factor resonance.",
    },
    {
      id: "hibbard",
      label: "Hibbard — 2^k - 1",
      description: "Odd Mersenne gaps (..., 31, 15, 7, 3, 1) bounding worst case to O(n^(3/2)).",
    },
    {
      id: "ciura",
      label: "Ciura — Fixed empirical sequence",
      description: "Empirical sequence [701, 301, 132, 57, 23, 10, 4, 1] filtered < n.",
    },
    {
      id: "custom",
      label: "Custom — User-defined",
      description: "User-defined strictly decreasing integer gap list ending at 1.",
    },
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
  },
  createInitialState(input, _seed, variant) {
    const strategy = normalizeGapStrategy(variant)
    const state = createInitialArrayState(
      input.values,
      `Ready for Shell Sort (${strategy} gaps).`,
      strategy,
    )
    state.supportsKeyExtraction = true
    state.shellState = createInitialShellState(input.values, strategy, input.gaps)
    state.totalPossiblePasses = state.shellState.totalGapPasses
    state.variables = {
      strategy: {
        name: "strategy",
        value: strategy,
        valueType: "string",
        scope: "global",
      },
      gaps: {
        name: "gaps",
        value: state.shellState.gapSequence,
        valueType: "array",
        scope: "global",
      },
    }
    return state
  },
  execute: executeShellSort,
  reduce(state, event) {
    return applyShellReducer(state, event)
  },
  complexity: SHELL_SORT_COMPLEXITY,
  sourceCode: getShellSortSourceCode(),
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
  learning: SHELL_SORT_LEARNING_METADATA,
}

import { applyUniversalEvent } from "../../../core/state-reducer"

function applyShellReducer(
  state: ReturnType<typeof createInitialArrayState>,
  event: ExecutionEvent,
) {
  return applyUniversalEvent(state, event)
}

export { z as shellSchemaNamespace }
