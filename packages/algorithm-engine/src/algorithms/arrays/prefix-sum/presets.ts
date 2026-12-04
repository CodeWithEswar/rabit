import type { InputPresetId } from "../../../core/contracts"
import type {
  PrefixRepresentation,
  PrefixSubarrayStrategy,
  PrefixSumMode,
  RangeQuerySpec,
  RectangleQuerySpec,
} from "../../../structures/arrays/prefix-sum-state"

export const PREFIX_SUM_CLASSIC_VALUES = [3, 1, 4, 2, 5, 6, 2] as const
export const PREFIX_SUM_CLASSIC_CAPACITY = 8 as const
export const PREFIX_SUM_CLASSIC_QUERY: RangeQuerySpec = {
  id: "q-classic",
  left: 2,
  right: 5,
}
export const PREFIX_SUM_CLASSIC_QUERIES: readonly RangeQuerySpec[] = [
  { id: "q1", left: 0, right: 2 },
  { id: "q2", left: 2, right: 5 },
  { id: "q3", left: 4, right: 6 },
  { id: "q4", left: 0, right: 6 },
]
export const PREFIX_SUM_CLASSIC_MATRIX: readonly (readonly number[])[] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]
export const PREFIX_SUM_CLASSIC_RECTANGLE: RectangleQuerySpec = {
  id: "rect-1",
  top: 1,
  left: 1,
  bottom: 2,
  right: 2,
}

export interface PrefixSumScenarioPreset {
  id: InputPresetId
  label: string
  description: string
  mode: PrefixSumMode
  representation: PrefixRepresentation
  values: readonly number[]
  capacity: number
  query?: RangeQuerySpec
  queries?: readonly RangeQuerySpec[]
  frequencyTarget?: number
  targetK?: number
  subarrayStrategy?: PrefixSubarrayStrategy
  matrix?: readonly (readonly number[])[]
  rectangle?: RectangleQuerySpec
}

export const PREFIX_SUM_SCENARIO_PRESETS: readonly PrefixSumScenarioPreset[] = [
  {
    id: "prefix-basic",
    label: "Basic [3, 1, 4, 2, 5, 6, 2] · Query [2, 5]",
    description: "Canonical exclusive range sum P[6] - P[2] = 21 - 4 = 17.",
    mode: "range-query",
    representation: "exclusive",
    values: [3, 1, 4, 2, 5, 6, 2],
    capacity: 8,
    query: { id: "q1", left: 2, right: 5 },
    queries: PREFIX_SUM_CLASSIC_QUERIES,
  },
  {
    id: "prefix-signed",
    label: "Signed [4, -2, 3, -5, 6] · Query [1, 3]",
    description: "Non-monotonic cumulative sums handling mixed negative and positive integers.",
    mode: "range-query",
    representation: "exclusive",
    values: [4, -2, 3, -5, 6],
    capacity: 8,
    query: { id: "q-signed", left: 1, right: 3 },
  },
  {
    id: "prefix-all-negative",
    label: "All negative [-2, -4, -1, -3]",
    description: "Strictly decreasing prefix sums demonstrating negative interval queries.",
    mode: "range-query",
    representation: "exclusive",
    values: [-2, -4, -1, -3],
    capacity: 6,
    query: { id: "q-neg", left: 1, right: 3 },
  },
  {
    id: "prefix-all-zero",
    label: "All zero [0, 0, 0, 0] · K = 0",
    description: "Every nonempty subarray sums to 0 (n(n+1)/2 = 10 matches).",
    mode: "subarray-sum",
    representation: "exclusive",
    values: [0, 0, 0, 0],
    capacity: 4,
    targetK: 0,
    subarrayStrategy: "optimized-map",
  },
  {
    id: "prefix-duplicates",
    label: "Frequency [2, 1, 2, 3, 2, 2] · target = 2",
    description: "Counts occurrences of target 2 across [1, 4] using F[5] - F[1] = 2.",
    mode: "frequency-prefix",
    representation: "exclusive",
    values: [2, 1, 2, 3, 2, 2],
    capacity: 8,
    frequencyTarget: 2,
    query: { id: "q-freq", left: 1, right: 4 },
  },
  {
    id: "prefix-repeated",
    label: "Repeated prefixes [1, -1, 1, -1] · K = 0",
    description: "Prefix 0 appears 3 times and prefix 1 appears 2 times (C(3,2)+C(2,2) = 4).",
    mode: "subarray-sum",
    representation: "exclusive",
    values: [1, -1, 1, -1],
    capacity: 6,
    targetK: 0,
    subarrayStrategy: "optimized-map",
  },
  {
    id: "prefix-subarray-target",
    label: "Subarray sum K=3 on [1, 2, 1, 2, 1]",
    description: "Single-pass prefix + frequency map counting 4 matching contiguous subarrays.",
    mode: "subarray-sum",
    representation: "exclusive",
    values: [1, 2, 1, 2, 1],
    capacity: 6,
    targetK: 3,
    subarrayStrategy: "optimized-map",
  },
  {
    id: "prefix-matrix-classic",
    label: "3×3 Matrix [[1..3],[4..6],[7..9]]",
    description: "Builds 4×4 padded matrix prefix and queries (1,1)..(2,2) = 28.",
    mode: "matrix-prefix",
    representation: "exclusive",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    capacity: 9,
    matrix: PREFIX_SUM_CLASSIC_MATRIX,
    rectangle: PREFIX_SUM_CLASSIC_RECTANGLE,
  },
  {
    id: "prefix-matrix-row",
    label: "One-row Matrix [[3, 1, 4, 2]]",
    description: "Edge-case 1×4 matrix verifying horizontal padded prefix sums.",
    mode: "matrix-prefix",
    representation: "exclusive",
    values: [3, 1, 4, 2],
    capacity: 4,
    matrix: [[3, 1, 4, 2]],
    rectangle: { id: "rect-row", top: 0, left: 1, bottom: 0, right: 2 },
  },
  {
    id: "prefix-matrix-col",
    label: "One-column Matrix [[3],[1],[4],[2]]",
    description: "Edge-case 4×1 matrix verifying vertical padded prefix sums.",
    mode: "matrix-prefix",
    representation: "exclusive",
    values: [3, 1, 4, 2],
    capacity: 4,
    matrix: [[3], [1], [4], [2]],
    rectangle: { id: "rect-col", top: 1, left: 0, bottom: 3, right: 0 },
  },
  {
    id: "prefix-matrix-signed",
    label: "Signed Matrix 3×3",
    description: "3×3 matrix with negative values checking inclusion-exclusion cancellation.",
    mode: "matrix-prefix",
    representation: "exclusive",
    values: [2, -1, 3, -4, 5, -2, 1, 2, -3],
    capacity: 9,
    matrix: [
      [2, -1, 3],
      [-4, 5, -2],
      [1, 2, -3],
    ],
    rectangle: { id: "rect-signed", top: 0, left: 1, bottom: 2, right: 2 },
  },
  {
    id: "single-element",
    label: "Singleton [42]",
    description: "Single element array with exclusive prefix [0, 42] and inclusive [42].",
    mode: "range-query",
    representation: "exclusive",
    values: [42],
    capacity: 4,
    query: { id: "q-single", left: 0, right: 0 },
  },
  {
    id: "empty-array",
    label: "Empty []",
    description: "Constructs empty inclusive [] or zero-sentinel exclusive [0].",
    mode: "construction",
    representation: "exclusive",
    values: [],
    capacity: 4,
  },
] as const

export function getPrefixSumPreset(
  presetId: InputPresetId,
): PrefixSumScenarioPreset | undefined {
  return PREFIX_SUM_SCENARIO_PRESETS.find((item) => item.id === presetId)
}

export interface PrefixCostEstimate {
  n: number
  q: number
  avgQueryLength: number
  representation: PrefixRepresentation
  buildInputReads: number
  buildPrefixReads: number
  buildAdditions: number
  buildPrefixWrites: number
  queryPrefixReads: number
  querySubtractions: number
  prefixArithmeticOps: number
  directArithmeticOps: number
  breakEvenQueries: string
}

export function computePrefixCostEstimate(params: {
  n: number
  q: number
  avgQueryLength: number
  representation?: PrefixRepresentation
}): PrefixCostEstimate {
  const n = Math.max(0, Math.trunc(params.n))
  const q = Math.max(0, Math.trunc(params.q))
  const avgQueryLength = Math.max(1, Math.min(n || 1, Math.trunc(params.avgQueryLength)))
  const rep = params.representation ?? "exclusive"

  const buildInputReads = n
  const buildPrefixReads = rep === "exclusive" ? n : Math.max(0, n - 1)
  const buildAdditions = rep === "exclusive" ? n : Math.max(0, n - 1)
  const buildPrefixWrites = rep === "exclusive" ? n + 1 : n

  const queryPrefixReads = rep === "exclusive" ? q * 2 : q * 2
  const querySubtractions = q
  const prefixArithmeticOps = buildAdditions + querySubtractions
  const directArithmeticOps = q * avgQueryLength

  return {
    n,
    q,
    avgQueryLength,
    representation: rep,
    buildInputReads,
    buildPrefixReads,
    buildAdditions,
    buildPrefixWrites,
    queryPrefixReads,
    querySubtractions,
    prefixArithmeticOps,
    directArithmeticOps,
    breakEvenQueries:
      avgQueryLength <= 1
        ? "Direct summation stays <= prefix arithmetic for length 1"
        : `${Math.ceil(buildAdditions / Math.max(1, avgQueryLength - 1))}+ queries`,
  }
}
