import type { InputPresetId } from "../../../core/contracts"
import type {
  ReversalRangeMode,
  ReversalStrategy,
} from "../../../structures/arrays/array-reversal-state"

export const ARRAY_REVERSAL_CLASSIC_VALUES = [
  10, 20, 30, 40, 50, 60, 70, 80,
] as const
export const ARRAY_REVERSAL_CLASSIC_CAPACITY = 8

export interface ArrayReversalScenarioPreset {
  id: InputPresetId
  label: string
  values: readonly number[]
  capacity: number
  strategy: ReversalStrategy
  rangeMode: ReversalRangeMode
  description: string
}

export const ARRAY_REVERSAL_SCENARIO_PRESETS: readonly ArrayReversalScenarioPreset[] =
  [
    {
      id: "reversal-even",
      label: "Even length [10, 20, 30, 40, 50, 60]",
      values: [10, 20, 30, 40, 50, 60],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "full" },
      description:
        "Even-length 6-element array requiring 3 symmetric swaps; pointers cross after completion.",
    },
    {
      id: "reversal-odd",
      label: "Odd length [10, 20, 30, 40, 50, 60, 70]",
      values: [10, 20, 30, 40, 50, 60, 70],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "full" },
      description:
        "Odd-length 7-element array where pointers meet at index 3 (value 40), avoiding self-swap.",
    },
    {
      id: "reversal-partial",
      label: "Partial [10..80] · range [2..5]",
      values: [10, 20, 30, 40, 50, 60, 70, 80],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "partial", start: 2, end: 5 },
      description:
        "Partial subrange [2..5] reversal producing [10, 20, 60, 50, 40, 30, 70, 80] while keeping prefix and suffix fixed.",
    },
    {
      id: "reversal-palindrome",
      label: "Palindrome [1, 2, 3, 2, 1]",
      values: [1, 2, 3, 2, 1],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "full" },
      description:
        "Palindromic input showing outer duplicate elements exchange positions by element identity.",
    },
    {
      id: "reversal-all-equal",
      label: "All equal [5, 5, 5, 5]",
      values: [5, 5, 5, 5],
      capacity: 6,
      strategy: "iterative",
      rangeMode: { kind: "full" },
      description:
        "Equal integer values confirming unconditional bidirectional swap execution without value short-circuiting.",
    },
    {
      id: "single-element",
      label: "Single element [42]",
      values: [42],
      capacity: 4,
      strategy: "iterative",
      rangeMode: { kind: "full" },
      description:
        "Single-element array reaching immediate termination (left = right = 0) with 0 swaps.",
    },
    {
      id: "empty-array",
      label: "Empty [] (Cap 4)",
      values: [],
      capacity: 4,
      strategy: "iterative",
      rangeMode: { kind: "full" },
      description:
        "Empty logical array inside capacity 4 completing safely with 0 swaps, 0 reads, and 0 writes.",
    },
  ] as const

export interface ReversalCostEstimate {
  n: number
  spanLength: number
  swaps: number
  reads: number
  writes: number
  auxWrites: number
  recursionDepth: number
  recursiveCalls: number
  auxiliaryMemoryLabel: string
}

export function computeReversalCostEstimate(params: {
  length: number
  spanLength?: number
  strategy: ReversalStrategy
  capacity?: number
}): ReversalCostEstimate {
  const n = Math.max(0, Math.trunc(params.length))
  const spanLength = Math.max(0, Math.min(n, Math.trunc(params.spanLength ?? n)))
  const capacity = Math.max(n, Math.trunc(params.capacity ?? n))

  if (params.strategy === "out-of-place") {
    return {
      n,
      spanLength,
      swaps: 0,
      reads: n,
      writes: 0,
      auxWrites: n,
      recursionDepth: 0,
      recursiveCalls: 0,
      auxiliaryMemoryLabel: `O(n) · buffer B[${capacity}]`,
    }
  }

  const swaps = Math.floor(spanLength / 2)
  const recursionCalls = params.strategy === "recursive" ? swaps + 1 : 0
  return {
    n,
    spanLength,
    swaps,
    reads: swaps * 2,
    writes: swaps * 2,
    auxWrites: 0,
    recursionDepth: recursionCalls,
    recursiveCalls: recursionCalls,
    auxiliaryMemoryLabel:
      params.strategy === "recursive"
        ? `O(n) call stack · ${recursionCalls} frames`
        : "O(1) · temp register only",
  }
}

export function getArrayReversalPreset(
  id: InputPresetId,
): ArrayReversalScenarioPreset | undefined {
  return ARRAY_REVERSAL_SCENARIO_PRESETS.find((preset) => preset.id === id)
}
