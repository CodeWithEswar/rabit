import type { InputPresetId } from "../../../core/contracts"
import type { KadaneInput } from "./schema"

export const KADANE_CLASSIC_VALUES = [-2, 1, -3, 4, -1, 2, 1, -5, 4] as const

export interface KadanePresetSpec {
  id: InputPresetId
  label: string
  description: string
  input: Partial<KadaneInput>
}

export const KADANE_PRESET_SPECS: readonly KadanePresetSpec[] = [
  {
    id: "kadane-classic",
    label: "Classic Maximum ([-2,1,-3,4,-1,2,1,-5,4])",
    description: "Max sum 6 at [3, 7) ([4, -1, 2, 1], length 4) with 2 restarts and 6 extensions.",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [-2, 1, -3, 4, -1, 2, 1, -5, 4],
    },
  },
  {
    id: "kadane-all-negative",
    label: "All Negative ([-8,-3,-6,-2,-5,-4])",
    description: "Selects least-negative singleton -2 at [3, 4) under nonempty semantics.",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [-8, -3, -6, -2, -5, -4],
    },
  },
  {
    id: "kadane-all-positive",
    label: "All Positive ([1,2,3,4,5])",
    description: "Entire array [0, 5) with 0 restarts, 4 extensions, sum 15.",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [1, 2, 3, 4, 5],
    },
  },
  {
    id: "kadane-mixed",
    label: "Mixed Signal ([5,-2,3,-1,2,-6,4])",
    description: "Carries positive net prefixes across small dips before dropping negative sums.",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [5, -2, 3, -1, 2, -6, 4],
    },
  },
  {
    id: "kadane-equal-ties",
    label: "Equal Sum Ties ([1,-1,1])",
    description: "Canonical earliest-range tie policy keeps [0, 1) (sum 1) over [2, 3) and [0, 3).",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [1, -1, 1],
    },
  },
  {
    id: "kadane-zero-prefix",
    label: "Zero Prefix ([0,2])",
    description: "Zero previous current extends on equal transition candidate -> [0, 2) sum 2.",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [0, 2],
    },
  },
  {
    id: "kadane-all-zero",
    label: "All Zeroes ([0,0,0])",
    description: "Nonempty picks earliest singleton [0, 1); allow-empty selects [0, 0).",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [0, 0, 0],
    },
  },
  {
    id: "kadane-singleton",
    label: "Singleton ([-7])",
    description: "Base case n=1: 1 read, 0 additions, 0 comparisons -> -7 at [0, 1).",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [-7],
    },
  },
  {
    id: "kadane-empty",
    label: "Empty Array ([])",
    description: "Nonempty returns null cleanly without reading A[0]; allow-empty returns 0 at [0, 0).",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [],
    },
  },
  {
    id: "kadane-minimum",
    label: "Minimum Subarray ([3,-4,2,-3,-1,7,-5])",
    description: "Reuses Kadane objective comparator to find -6 at [1, 5).",
    input: {
      mode: "minimum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [3, -4, 2, -3, -1, 7, -5],
    },
  },
  {
    id: "kadane-circular-classic",
    label: "Circular Wrap ([5,-3,5])",
    description: "Linear max 7 vs complement 7 - (-3) = 10 -> wrapping segments [2, 3), [0, 1).",
    input: {
      mode: "maximum-circular-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [5, -3, 5],
    },
  },
  {
    id: "kadane-circular-complement",
    label: "Circular Complement ([8,-1,-3,8])",
    description: "Excludes [1, 3) (-4) from total 12 -> complement 16 via segments [3, 4), [0, 1).",
    input: {
      mode: "maximum-circular-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [8, -1, -3, 8],
    },
  },
  {
    id: "kadane-circular-ties",
    label: "Circular Tied Candidates ([3,-2,2,-3])",
    description: "Linear max 3 ties complement 3 -> deterministic candidate policy picks linear [0, 1).",
    input: {
      mode: "maximum-circular-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [3, -2, 2, -3],
    },
  },
  {
    id: "kadane-circular-negative",
    label: "Circular All Negative ([-3,-2,-5])",
    description: "Excluded min [0, 3) covers whole array -> empty complement rejected -> linear -2 at [1, 2).",
    input: {
      mode: "maximum-circular-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [-3, -2, -5],
    },
  },
  {
    id: "kadane-circular-singleton",
    label: "Circular Singleton ([7])",
    description: "Single element circular input yields [0, 1) with wraps=false.",
    input: {
      mode: "maximum-circular-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [7],
    },
  },
  {
    id: "kadane-max-size",
    label: "Deterministic 32-Element Wave",
    description: "Larger 32-element signed wave testing scale, scrolling, and bar scaling.",
    input: {
      mode: "maximum-subarray",
      variant: "space-optimized",
      subarrayPolicy: "nonempty",
      values: [
        4, -6, 8, -2, 5, -9, 12, -3, 7, -4, 6, -11, 3, 9, -2, 4,
        -8, 5, 7, -1, -5, 10, -3, 2, -7, 6, 4, -5, 8, -4, 3, -2,
      ],
    },
  },
] as const

export function getKadanePresetInput(
  presetId: InputPresetId,
): Partial<KadaneInput> | null {
  const match = KADANE_PRESET_SPECS.find((p) => p.id === presetId)
  return match ? { ...match.input, values: match.input.values ? [...match.input.values] : undefined } : null
}
