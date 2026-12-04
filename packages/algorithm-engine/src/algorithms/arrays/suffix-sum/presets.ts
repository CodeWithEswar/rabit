import type { InputPresetId } from "../../../core/contracts"
import type { RangeQuerySpec } from "../../../structures/arrays/prefix-sum-state"
import type {
  EquilibriumStrategy,
  EquilibriumTarget,
  ProductStrategy,
  SuffixRepresentation,
  SuffixSumMode,
} from "../../../structures/arrays/suffix-sum-state"

export const SUFFIX_SUM_CLASSIC_VALUES = [3, 1, 4, 2, 5, 6, 2] as const
export const SUFFIX_SUM_FIVE_VALUES = [3, 1, 4, 2, 5] as const
export const SUFFIX_SUM_CLASSIC_CAPACITY = 8 as const
export const SUFFIX_SUM_CLASSIC_QUERY: RangeQuerySpec = {
  id: "sq-classic",
  left: 2,
  right: 5,
}
export const SUFFIX_SUM_CLASSIC_QUERIES: readonly RangeQuerySpec[] = [
  { id: "sq1", left: 0, right: 2 },
  { id: "sq2", left: 2, right: 5 },
  { id: "sq3", left: 4, right: 6 },
  { id: "sq4", left: 0, right: 6 },
]

export interface SuffixSumScenarioPreset {
  id: InputPresetId
  label: string
  description: string
  mode: SuffixSumMode
  representation: SuffixRepresentation
  values: readonly number[]
  capacity: number
  query?: RangeQuerySpec
  queries?: readonly RangeQuerySpec[]
  frequencyTarget?: number
  equilibriumStrategy?: EquilibriumStrategy
  equilibriumTarget?: EquilibriumTarget
  productStrategy?: ProductStrategy
  splitBoundary?: number
}

export const SUFFIX_SUM_SCENARIO_PRESETS: readonly SuffixSumScenarioPreset[] = [
  {
    id: "suffix-basic",
    label: "Basic [3,1,4,2,5,6,2] · Query [2,5]",
    description:
      "Canonical padded suffix [23,20,19,15,13,8,2,0] with range query S[2] - S[6] = 17.",
    mode: "range-query",
    representation: "padded-inclusive",
    values: [3, 1, 4, 2, 5, 6, 2],
    capacity: 8,
    query: { id: "sq-basic", left: 2, right: 5 },
    queries: SUFFIX_SUM_CLASSIC_QUERIES,
  },
  {
    id: "suffix-classic",
    label: "Classic 5-element [3,1,4,2,5]",
    description:
      "Canonical reverse accumulation S = [15,12,11,7,5,0], E = [12,11,7,5,0], P = [0,3,4,8,10,15].",
    mode: "construction",
    representation: "padded-inclusive",
    values: [3, 1, 4, 2, 5],
    capacity: 8,
    query: { id: "sq-5", left: 1, right: 3 },
    splitBoundary: 3,
  },
  {
    id: "suffix-signed",
    label: "Signed [4,-2,3,-5,6] · Query [1,3]",
    description:
      "Non-monotonic reverse suffix S = [6,2,4,1,6,0] with signed range query S[1] - S[4] = -4.",
    mode: "range-query",
    representation: "padded-inclusive",
    values: [4, -2, 3, -5, 6],
    capacity: 8,
    query: { id: "sq-signed", left: 1, right: 3 },
  },
  {
    id: "suffix-all-negative",
    label: "All negative [-2,-4,-1,-3]",
    description: "Reverse accumulation across strictly negative numbers.",
    mode: "construction",
    representation: "padded-inclusive",
    values: [-2, -4, -1, -3],
    capacity: 6,
  },
  {
    id: "suffix-all-zero",
    label: "All zero [0,0,0,0]",
    description: "Every index is an equilibrium index and every split balances to 0.",
    mode: "equilibrium-index",
    representation: "padded-inclusive",
    values: [0, 0, 0, 0],
    capacity: 6,
    equilibriumStrategy: "optimized",
    equilibriumTarget: "all",
  },
  {
    id: "suffix-duplicates",
    label: "Duplicates [2,1,2,3,2,2] · Target 2",
    description:
      "Frequency suffix F = [4,3,3,2,2,1,0] counting target 2 across [1,4] = 2.",
    mode: "frequency-suffix",
    representation: "padded-inclusive",
    values: [2, 1, 2, 3, 2, 2],
    capacity: 8,
    frequencyTarget: 2,
    query: { id: "sq-freq", left: 1, right: 4 },
  },
  {
    id: "suffix-equilibrium",
    label: "Equilibrium [1,7,3,6,5,6]",
    description: "Classic equilibrium pivot at index 3 where 1+7+3 = 11 = 5+6.",
    mode: "equilibrium-index",
    representation: "padded-inclusive",
    values: [1, 7, 3, 6, 5, 6],
    capacity: 8,
    equilibriumStrategy: "optimized",
    equilibriumTarget: "all",
  },
  {
    id: "suffix-multiple-equilibrium",
    label: "Multiple equilibria [0,0,0]",
    description: "Every position [0,1,2] satisfies left sum == right sum (0 == 0).",
    mode: "equilibrium-index",
    representation: "padded-inclusive",
    values: [0, 0, 0],
    capacity: 4,
    equilibriumStrategy: "optimized",
    equilibriumTarget: "all",
  },
  {
    id: "suffix-equal-partition",
    label: "Equal partition [1,2,3,3,3]",
    description: "Split boundary k = 3 divides array into [1,2,3] (6) and [3,3] (6).",
    mode: "equal-partition",
    representation: "padded-inclusive",
    values: [1, 2, 3, 3, 3],
    capacity: 8,
  },
  {
    id: "suffix-min-difference",
    label: "Min partition diff [3,1,4,2,5]",
    description: "Evaluates boundaries k=1..4 showing optimal diff = 1 at boundary k = 3.",
    mode: "minimum-partition-difference",
    representation: "padded-inclusive",
    values: [3, 1, 4, 2, 5],
    capacity: 8,
  },
  {
    id: "suffix-product",
    label: "Product [1,2,3,4]",
    description: "Bidirectional exclusive products yielding [24,12,8,6] without division.",
    mode: "product-except-self",
    representation: "padded-inclusive",
    values: [1, 2, 3, 4],
    capacity: 6,
    productStrategy: "optimized",
  },
  {
    id: "suffix-product-zero",
    label: "Product 1 zero [1,2,0,4]",
    description: "Single zero safely produces [0,0,8,0] via exclusive prefix × suffix.",
    mode: "product-except-self",
    representation: "padded-inclusive",
    values: [1, 2, 0, 4],
    capacity: 6,
    productStrategy: "optimized",
  },
  {
    id: "suffix-product-two-zeroes",
    label: "Product 2 zeroes [0,2,0,4]",
    description: "Two zeroes ensure every output position equals 0.",
    mode: "product-except-self",
    representation: "padded-inclusive",
    values: [0, 2, 0, 4],
    capacity: 6,
    productStrategy: "optimized",
  },
  {
    id: "suffix-singleton",
    label: "Singleton [42]",
    description: "Length-1 array: equilibrium [0], product [1], no nonempty 2-part split.",
    mode: "equilibrium-index",
    representation: "padded-inclusive",
    values: [42],
    capacity: 2,
    equilibriumStrategy: "optimized",
    equilibriumTarget: "all",
  },
  {
    id: "suffix-empty",
    label: "Empty []",
    description: "Empty input yielding padded suffix [0], inclusive/exclusive [], product [].",
    mode: "construction",
    representation: "padded-inclusive",
    values: [],
    capacity: 2,
  },
]

export function getSuffixSumPreset(
  presetId: string,
): SuffixSumScenarioPreset | undefined {
  return SUFFIX_SUM_SCENARIO_PRESETS.find((item) => item.id === presetId)
}

export interface SuffixUpdateCostComparison {
  n: number
  index: number
  affectedPrefixEntries: number
  affectedSuffixEntries: number
}

export function computeSuffixPointUpdateCost(
  n: number,
  index: number,
): SuffixUpdateCostComparison {
  const safeN = Math.max(0, Math.trunc(n))
  const safeIdx =
    safeN === 0 ? 0 : Math.min(safeN - 1, Math.max(0, Math.trunc(index)))
  return {
    n: safeN,
    index: safeIdx,
    affectedPrefixEntries: safeN === 0 ? 0 : safeN - safeIdx,
    affectedSuffixEntries: safeN === 0 ? 0 : safeIdx + 1,
  }
}
