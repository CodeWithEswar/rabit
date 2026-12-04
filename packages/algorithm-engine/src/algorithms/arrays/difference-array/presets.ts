import type { InputPresetId } from "../../../core/contracts"
import type {
  DifferenceArrayMode,
  DifferenceRepresentation,
  EndpointConvention,
  RangeUpdateSpec,
  RectangleUpdateSpec,
} from "../../../structures/arrays/difference-array-state"

export const DIFFERENCE_CLASSIC_VALUES = [2, 4, 6, 8, 10, 12] as const
export const DIFFERENCE_CLASSIC_CAPACITY = 8 as const

export const DIFFERENCE_CLASSIC_SINGLE_UPDATE: RangeUpdateSpec = {
  id: "du-single",
  left: 1,
  right: 3,
  delta: 5,
  enabled: true,
}

export const DIFFERENCE_CLASSIC_OVERLAPPING_UPDATES: readonly RangeUpdateSpec[] = [
  { id: "du-ov-1", left: 1, right: 3, delta: 5, enabled: true },
  { id: "du-ov-2", left: 2, right: 5, delta: 2, enabled: true },
  { id: "du-ov-3", left: 0, right: 2, delta: -1, enabled: true },
]

export const DIFFERENCE_CLASSIC_MATRIX: readonly (readonly number[])[] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]

export const DIFFERENCE_CLASSIC_RECTANGLE: RectangleUpdateSpec = {
  id: "rect-classic",
  r1: 0,
  c1: 1,
  r2: 1,
  c2: 2,
  delta: 5,
  enabled: true,
}

export interface DifferenceArrayScenarioPreset {
  id: InputPresetId
  label: string
  description: string
  mode: DifferenceArrayMode
  representation: DifferenceRepresentation
  endpointConvention?: EndpointConvention
  values: readonly number[]
  capacity: number
  updates?: readonly RangeUpdateSpec[]
  matrix?: readonly (readonly number[])[]
  rectangles?: readonly RectangleUpdateSpec[]
}

export const DIFFERENCE_ARRAY_SCENARIO_PRESETS: readonly DifferenceArrayScenarioPreset[] = [
  {
    id: "diff-basic",
    label: "Basic [2,4,6,8,10,12] · [1,3] +5",
    description:
      "Classic constant-step array with padded D=[2,2,2,2,2,2,-12], range [1,3] +5 -> [2,9,11,13,10,12].",
    mode: "single-update",
    representation: "padded",
    values: [2, 4, 6, 8, 10, 12],
    capacity: 8,
    updates: [DIFFERENCE_CLASSIC_SINGLE_UPDATE],
  },
  {
    id: "diff-constant",
    label: "Constant [5,5,5,5,5] · [1,3] -2",
    description:
      "Zero interior differences [5,0,0,0,0,-5] updated negatively by -2 over [1,3].",
    mode: "single-update",
    representation: "padded",
    values: [5, 5, 5, 5, 5],
    capacity: 8,
    updates: [{ id: "du-const", left: 1, right: 3, delta: -2, enabled: true }],
  },
  {
    id: "diff-signed",
    label: "Signed [4,-2,3,-5,6]",
    description:
      "Mixed positive and negative values yielding signed differences [4,-6,5,-8,11,-6].",
    mode: "construction",
    representation: "padded",
    values: [4, -2, 3, -5, 6],
    capacity: 8,
  },
  {
    id: "diff-decreasing",
    label: "Decreasing [10,8,6,4,2]",
    description:
      "Strictly decreasing values producing constant -2 interior differences.",
    mode: "construction",
    representation: "padded",
    values: [10, 8, 6, 4, 2],
    capacity: 8,
  },
  {
    id: "diff-zero",
    label: "Zero baseline [0,0,0,0,0,0]",
    description:
      "Zero-initialized buffer ideal for overlapping batch updates and coverage.",
    mode: "multiple-updates",
    representation: "padded",
    values: [0, 0, 0, 0, 0, 0],
    capacity: 8,
    updates: DIFFERENCE_CLASSIC_OVERLAPPING_UPDATES,
  },
  {
    id: "diff-overlapping",
    label: "Overlapping updates [1,3]+5, [2,5]+2, [0,2]-1",
    description:
      "Multiple overlapping additions producing D=[-1,5,2,1,-5,0,-2] and output [-1,4,6,7,2,2].",
    mode: "multiple-updates",
    representation: "padded",
    values: [0, 0, 0, 0, 0, 0],
    capacity: 8,
    updates: DIFFERENCE_CLASSIC_OVERLAPPING_UPDATES,
  },
  {
    id: "diff-cancellation",
    label: "Opposite cancellation [1,3]+7 & [1,3]-7",
    description:
      "Shows additive inverse cancellation restoring exact D and closed zero sum.",
    mode: "boundary-cancellation",
    representation: "padded",
    values: [1, 2, 3, 4],
    capacity: 6,
    updates: [
      { id: "du-cancel-1", left: 1, right: 3, delta: 7, enabled: true },
      { id: "du-cancel-2", left: 1, right: 3, delta: -7, enabled: true },
    ],
  },
  {
    id: "diff-point",
    label: "Point update [2,2] +10 on [2,4,6,8]",
    description:
      "Degenerate single-element update using uniform L = R range-add kernel.",
    mode: "single-update",
    representation: "padded",
    values: [2, 4, 6, 8],
    capacity: 6,
    updates: [{ id: "du-pt", left: 2, right: 2, delta: 10, enabled: true }],
  },
  {
    id: "diff-full-range",
    label: "Full-array [0,2] +4 on [1,2,3]",
    description:
      "Entire array increment updating D[0] and sentinel D[n] without intermediate differences changing.",
    mode: "single-update",
    representation: "padded",
    values: [1, 2, 3],
    capacity: 6,
    updates: [{ id: "du-full", left: 0, right: 2, delta: 4, enabled: true }],
  },
  {
    id: "diff-coverage",
    label: "Coverage length 7 · [1,3], [2,5], [4,6]",
    description:
      "Interval coverage counts [0,1,2,2,2,2,1] with maximum overlap 2 at indices [2,3,4,5].",
    mode: "maximum-overlap",
    representation: "padded",
    values: [0, 0, 0, 0, 0, 0, 0],
    capacity: 8,
    updates: [
      { id: "cov-1", left: 1, right: 3, delta: 1, enabled: true },
      { id: "cov-2", left: 2, right: 5, delta: 1, enabled: true },
      { id: "cov-3", left: 4, right: 6, delta: 1, enabled: true },
    ],
  },
  {
    id: "diff-singleton",
    label: "Singleton [42] · [0,0] +8",
    description: "Single-element padded D = [42, -42] updated by +8 to [50].",
    mode: "single-update",
    representation: "padded",
    values: [42],
    capacity: 4,
    updates: [{ id: "du-single-elt", left: 0, right: 0, delta: 8, enabled: true }],
  },
  {
    id: "diff-empty",
    label: "Empty []",
    description: "Empty input with standard [] and closed padded [0].",
    mode: "construction",
    representation: "padded",
    values: [],
    capacity: 4,
    updates: [],
  },
  {
    id: "diff-matrix-classic",
    label: "2D Matrix 3×3 · Rect (0,1)..(1,2) +5",
    description:
      "Zero-extended 4×4 difference matrix with 4-corner +5 rectangle update and reconstruction.",
    mode: "matrix-update",
    representation: "padded",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    capacity: 9,
    matrix: DIFFERENCE_CLASSIC_MATRIX,
    rectangles: [DIFFERENCE_CLASSIC_RECTANGLE],
  },
  {
    id: "diff-matrix-zero",
    label: "2D Matrix 4×4 Zero · 2 Rectangles",
    description:
      "Zero 4×4 matrix accumulating overlapping rectangles (0,0)..(2,2) +3 and (1,1)..(3,3) +2.",
    mode: "matrix-update",
    representation: "padded",
    values: Array.from({ length: 16 }, () => 0),
    capacity: 16,
    matrix: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    rectangles: [
      { id: "mr-1", r1: 0, c1: 0, r2: 2, c2: 2, delta: 3, enabled: true },
      { id: "mr-2", r1: 1, c1: 1, r2: 3, c2: 3, delta: 2, enabled: true },
    ],
  },
  {
    id: "diff-matrix-signed",
    label: "2D Signed Matrix · Rect -4",
    description:
      "Signed 3×3 matrix with negative rectangle update demonstrating signed inclusion-exclusion.",
    mode: "matrix-update",
    representation: "padded",
    values: [2, -1, 3, -4, 5, -2, 1, 2, -3],
    capacity: 9,
    matrix: [
      [2, -1, 3],
      [-4, 5, -2],
      [1, 2, -3],
    ],
    rectangles: [{ id: "mr-sign", r1: 0, c1: 0, r2: 1, c2: 1, delta: -4, enabled: true }],
  },
  {
    id: "diff-matrix-row",
    label: "2D Single-Row 1×4",
    description: "1×4 row vector embedded in a 2×5 padded difference matrix.",
    mode: "matrix-update",
    representation: "padded",
    values: [3, 1, 4, 2],
    capacity: 4,
    matrix: [[3, 1, 4, 2]],
    rectangles: [{ id: "mr-row", r1: 0, c1: 1, r2: 0, c2: 2, delta: 6, enabled: true }],
  },
  {
    id: "diff-matrix-col",
    label: "2D Single-Column 4×1",
    description: "4×1 column vector embedded in a 5×2 padded difference matrix.",
    mode: "matrix-update",
    representation: "padded",
    values: [3, 1, 4, 2],
    capacity: 4,
    matrix: [[3], [1], [4], [2]],
    rectangles: [{ id: "mr-col", r1: 1, c1: 0, r2: 3, c2: 0, delta: -2, enabled: true }],
  },
  {
    id: "diff-matrix-singleton",
    label: "2D Singleton [[7]] · Rect -3",
    description: "1×1 matrix padded to [[7,-7],[-7,7]] and updated by -3 to [[4]].",
    mode: "matrix-update",
    representation: "padded",
    values: [7],
    capacity: 4,
    matrix: [[7]],
    rectangles: [{ id: "mr-single", r1: 0, c1: 0, r2: 0, c2: 0, delta: -3, enabled: true }],
  },
] as const

export function getDifferenceArrayPreset(
  id: InputPresetId,
): DifferenceArrayScenarioPreset | undefined {
  return DIFFERENCE_ARRAY_SCENARIO_PRESETS.find((preset) => preset.id === id)
}
