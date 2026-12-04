import type { InputPresetId } from "../../../core/contracts"
import type {
  RotationDirection,
  RotationStrategy,
} from "../../../structures/arrays/array-rotation-state"
import { computeGcd } from "../../../structures/math/gcd"
import { normalizeRotationParameters } from "./normalization"

export const ARRAY_ROTATION_CLASSIC_VALUES = [1, 2, 3, 4, 5, 6, 7, 8] as const
export const ARRAY_ROTATION_CLASSIC_CAPACITY = 8
export const ARRAY_ROTATION_CLASSIC_DISTANCE = 3

export interface ArrayRotationScenarioPreset {
  id: InputPresetId
  label: string
  values: readonly number[]
  capacity: number
  distance: number
  direction: RotationDirection
  strategy: RotationStrategy
  description: string
}

export const ARRAY_ROTATION_SCENARIO_PRESETS: readonly ArrayRotationScenarioPreset[] =
  [
    {
      id: "rotation-left-3",
      label: "Left 3 [1..8]",
      values: [1, 2, 3, 4, 5, 6, 7, 8],
      capacity: 8,
      distance: 3,
      direction: "left",
      strategy: "reversal",
      description:
        "Classic 8-element left rotation by 3 positions (7 swaps in three-reversal).",
    },
    {
      id: "rotation-right-3",
      label: "Right 3 [1..8]",
      values: [1, 2, 3, 4, 5, 6, 7, 8],
      capacity: 8,
      distance: 3,
      direction: "right",
      strategy: "reversal",
      description:
        "Classic 8-element right rotation by 3 showing full-first reversal order.",
    },
    {
      id: "rotation-multiple-cycles",
      label: "Multiple cycles [1..6] Left 2",
      values: [1, 2, 3, 4, 5, 6],
      capacity: 8,
      distance: 2,
      direction: "left",
      strategy: "juggling",
      description:
        "Six-element left rotation by 2 splitting into gcd(6,2) = 2 disjoint cycles of length 3.",
    },
    {
      id: "rotation-coprime",
      label: "Coprime [1..7] Left 3",
      values: [1, 2, 3, 4, 5, 6, 7],
      capacity: 8,
      distance: 3,
      direction: "left",
      strategy: "juggling",
      description:
        "Coprime (7, 3) with gcd = 1 forming one closed cycle visiting all 7 slots.",
    },
    {
      id: "rotation-four-cycles",
      label: "Four cycles [1..12] Left 4",
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      capacity: 12,
      distance: 4,
      direction: "left",
      strategy: "juggling",
      description:
        "Twelve-element left rotation by 4 splitting into 4 independent cycles of length 3.",
    },
    {
      id: "rotation-large-distance",
      label: "Large distance [1..5] Left 17",
      values: [1, 2, 3, 4, 5],
      capacity: 8,
      distance: 17,
      direction: "left",
      strategy: "reversal",
      description:
        "Large distance 17 normalizing to k = 17 mod 5 = 2 before kernel execution.",
    },
    {
      id: "rotation-negative-distance",
      label: "Negative distance [1..5] Left -2",
      values: [1, 2, 3, 4, 5],
      capacity: 8,
      distance: -2,
      direction: "left",
      strategy: "reversal",
      description:
        "Negative left distance -2 normalizing to k = 3 (equivalent to positive right rotation by 2).",
    },
    {
      id: "rotation-duplicates",
      label: "Duplicates [4, 7, 4, 7] Left 1",
      values: [4, 7, 4, 7],
      capacity: 6,
      distance: 1,
      direction: "left",
      strategy: "juggling",
      description:
        "Duplicate integer values confirming stable element identities rotate faithfully.",
    },
    {
      id: "rotation-all-equal",
      label: "All equal [5, 5, 5, 5] Right 1",
      values: [5, 5, 5, 5],
      capacity: 6,
      distance: 1,
      direction: "right",
      strategy: "reversal",
      description:
        "Equal values confirming full rotation execution without skipping assignments.",
    },
    {
      id: "rotation-noop",
      label: "No-op [1, 2, 3, 4] Left 8",
      values: [1, 2, 3, 4],
      capacity: 6,
      distance: 8,
      direction: "left",
      strategy: "reversal",
      description:
        "Distance divisible by n normalizing to k = 0 and short-circuiting with 0 memory operations.",
    },
    {
      id: "single-element",
      label: "Singleton [42]",
      values: [42],
      capacity: 4,
      distance: 3,
      direction: "left",
      strategy: "reversal",
      description: "Singleton array short-circuiting cleanly as a no-op.",
    },
    {
      id: "empty-array",
      label: "Empty [] (Cap 4)",
      values: [],
      capacity: 4,
      distance: 3,
      direction: "left",
      strategy: "reversal",
      description: "Empty array avoiding modulo by zero and executing 0 operations.",
    },
  ] as const

export function getArrayRotationPreset(
  id: InputPresetId,
): ArrayRotationScenarioPreset | undefined {
  return ARRAY_ROTATION_SCENARIO_PRESETS.find((preset) => preset.id === id)
}

export interface RotationCostEstimate {
  n: number
  k: number
  d: number
  isNoOp: boolean
  reads: number
  writes: number
  outputWrites: number
  swaps: number
  tempAssignments: number
  shifts: number
  reversalPhases: number
  cycles: number
  cycleLength: number
  gcd: number
  auxiliaryMemoryLabel: string
}

export function computeRotationCostEstimate(params: {
  length: number
  distance: number
  direction: RotationDirection
  strategy: RotationStrategy
  capacity?: number
}): RotationCostEstimate {
  const n = Math.max(0, Math.trunc(params.length))
  const cap = Math.max(n, Math.trunc(params.capacity ?? n))
  const norm = normalizeRotationParameters({
    length: n,
    distance: Math.trunc(params.distance),
    direction: params.direction,
  })
  const k = norm.normalizedDistance
  const d = norm.effectiveLeftDistance

  if (norm.isNoOp) {
    return {
      n,
      k,
      d,
      isNoOp: true,
      reads: 0,
      writes: 0,
      outputWrites: 0,
      swaps: 0,
      tempAssignments: 0,
      shifts: 0,
      reversalPhases: 0,
      cycles: n,
      cycleLength: n > 0 ? 1 : 0,
      gcd: n,
      auxiliaryMemoryLabel: "No-op (0 ops)",
    }
  }

  const g = computeGcd(n, d)
  if (params.strategy === "repeated-shift") {
    return {
      n,
      k,
      d,
      isNoOp: false,
      reads: n * k,
      writes: n * k,
      outputWrites: 0,
      swaps: 0,
      tempAssignments: k,
      shifts: k,
      reversalPhases: 0,
      cycles: g,
      cycleLength: Math.floor(n / g),
      gcd: g,
      auxiliaryMemoryLabel: "O(1) · temp register only",
    }
  }
  if (params.strategy === "auxiliary-buffer") {
    return {
      n,
      k,
      d,
      isNoOp: false,
      reads: n,
      writes: 0,
      outputWrites: n,
      swaps: 0,
      tempAssignments: 0,
      shifts: 0,
      reversalPhases: 0,
      cycles: g,
      cycleLength: Math.floor(n / g),
      gcd: g,
      auxiliaryMemoryLabel: `O(C) · buffer B[${cap}]`,
    }
  }
  if (params.strategy === "reversal") {
    const swaps =
      Math.floor(k / 2) + Math.floor((n - k) / 2) + Math.floor(n / 2)
    return {
      n,
      k,
      d,
      isNoOp: false,
      reads: swaps * 2,
      writes: swaps * 2,
      outputWrites: 0,
      swaps,
      tempAssignments: swaps,
      shifts: 0,
      reversalPhases: 3,
      cycles: g,
      cycleLength: Math.floor(n / g),
      gcd: g,
      auxiliaryMemoryLabel: "O(1) · temp register only",
    }
  }
  return {
    n,
    k,
    d,
    isNoOp: false,
    reads: n,
    writes: n,
    outputWrites: 0,
    swaps: 0,
    tempAssignments: g,
    shifts: 0,
    reversalPhases: 0,
    cycles: g,
    cycleLength: Math.floor(n / g),
    gcd: g,
    auxiliaryMemoryLabel: `O(1) · ${g} cycle(s) of length ${Math.floor(n / g)}`,
  }
}
