import type { InputPresetId } from "../../../core/contracts"
import type {
  TraversalDirection,
  TraversalOperation,
} from "../../../structures/arrays/array-traversal-state"

export const ARRAY_TRAVERSAL_CLASSIC_VALUES = [12, 7, 25, 9, 18, 4] as const
export const ARRAY_TRAVERSAL_DUPLICATES_VALUES = [4, 2, 4, 7, 4, 9] as const

export interface ArrayTraversalPresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  direction?: TraversalDirection
  stride?: number
  operation?: TraversalOperation
  target?: number
}

export const ARRAY_TRAVERSAL_SCENARIO_PRESETS: readonly ArrayTraversalPresetSpec[] = [
  {
    id: "traversal-basic",
    label: "Basic [12, 7, 25, 9, 18, 4]",
    description: "Six-element classic sequence summing to 75 forward or 55 with stride 2.",
    values: [...ARRAY_TRAVERSAL_CLASSIC_VALUES],
    direction: "forward",
    stride: 1,
    operation: "sum",
  },
  {
    id: "ascending",
    label: "Sorted [2, 4, 6, 8, 10, 12]",
    description: "Increasing six-element integer sequence.",
    values: [2, 4, 6, 8, 10, 12],
    direction: "forward",
    stride: 1,
    operation: "sum",
  },
  {
    id: "descending",
    label: "Reverse sorted [12, 10, 8, 6, 4, 2]",
    description: "Decreasing six-element integer sequence.",
    values: [12, 10, 8, 6, 4, 2],
    direction: "reverse",
    stride: 1,
    operation: "min",
  },
  {
    id: "negative-values",
    label: "Negatives [-8, -3, -12, -1, -6]",
    description: "All-negative signed values verifying minimum/maximum never initialize to zero.",
    values: [-8, -3, -12, -1, -6],
    direction: "forward",
    stride: 1,
    operation: "max",
  },
  {
    id: "mixed",
    label: "Mixed [-5, 0, 8, -2, 14, 3]",
    description: "Signed sequence containing negative, zero, and positive values.",
    values: [-5, 0, 8, -2, 14, 3],
    direction: "forward",
    stride: 1,
    operation: "average",
  },
  {
    id: "duplicates-array",
    label: "Duplicates [4, 2, 4, 7, 4, 9]",
    description: "Repeated key 4 matching indices 0, 2, 4 (match count = 3).",
    values: [...ARRAY_TRAVERSAL_DUPLICATES_VALUES],
    direction: "forward",
    stride: 1,
    operation: "count-matching",
    target: 4,
  },
  {
    id: "all-equal",
    label: "All equal [5, 5, 5, 5, 5]",
    description: "Uniform ties confirming encounter-order minimum/maximum index preservation.",
    values: [5, 5, 5, 5, 5],
    direction: "forward",
    stride: 1,
    operation: "min",
  },
  {
    id: "single-element",
    label: "Singleton [42]",
    description: "Single-element boundary array with 1 read and 0 min/max comparisons.",
    values: [42],
    direction: "forward",
    stride: 1,
    operation: "min",
  },
  {
    id: "empty-array",
    label: "Empty []",
    description: "Zero elements yielding 0 sum/count and null minimum, maximum, and average.",
    values: [],
    direction: "forward",
    stride: 1,
    operation: "average",
  },
]

export function getArrayTraversalPreset(
  presetId: InputPresetId,
): ArrayTraversalPresetSpec | undefined {
  return ARRAY_TRAVERSAL_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
