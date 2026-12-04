import { z } from "zod"
import type {
  EquilibriumStrategy,
  EquilibriumTarget,
  ProductStrategy,
  SuffixRepresentation,
  SuffixSumMode,
} from "../../../structures/arrays/suffix-sum-state"
import { assertSafePrefixInteger } from "../prefix-sum/schema"

export const SUFFIX_SUM_INPUT_LIMITS = {
  minLength: 0,
  maxLength: 128,
  maxCapacity: 256,
  minValue: -999_999,
  maxValue: 999_999,
  maxQueries: 128,
  productMaxLength: 64,
  productMinValue: -999,
  productMaxValue: 999,
  productMaxBitLength: 4096,
  defaultFrequencyTarget: 2,
} as const

export const SUFFIX_SUM_MODE_OPTIONS: readonly {
  id: SuffixSumMode
  label: string
  description: string
}[] = [
  {
    id: "construction",
    label: "Suffix construction",
    description:
      "Right-to-left cumulative suffix array build (padded, inclusive, or exclusive).",
  },
  {
    id: "range-query",
    label: "Range query S[L] − S[R+1]",
    description:
      "Preprocess suffix once in Θ(n) and answer one [L, R] sum in Θ(1).",
  },
  {
    id: "multiple-queries",
    label: "Multiple queries Θ(n + q)",
    description:
      "Build immutable suffix snapshot once and answer all queries without rebuilding.",
  },
  {
    id: "suffix-average",
    label: "Suffix average",
    description:
      "Exact rational sum/(R - L + 1) across suffix [i..n-1] or interval [L..R].",
  },
  {
    id: "frequency-suffix",
    label: "Frequency suffix F[i]",
    description:
      "Right-to-left indicator count suffix answering occurrences of target t in Θ(1).",
  },
  {
    id: "prefix-suffix",
    label: "Prefix–suffix comparison",
    description:
      "Aligned padded prefix P, input A, and padded suffix S proving P[k] + S[k] = TotalSum.",
  },
  {
    id: "equilibrium-index",
    label: "Equilibrium index",
    description:
      "Find pivot indices i where strictly left sum == strictly right sum (precomputed or O(1) space).",
  },
  {
    id: "equal-partition",
    label: "Equal-sum partition",
    description:
      "Find nonempty split boundaries 1 <= k < n where P[k] == S[k].",
  },
  {
    id: "minimum-partition-difference",
    label: "Min partition difference",
    description:
      "Evaluate all nonempty split boundaries 1 <= k < n to minimize |P[k] - S[k]|.",
  },
  {
    id: "product-except-self",
    label: "Product Except Self",
    description:
      "Bidirectional exclusive prefix and suffix products using bounded exact BigInt arithmetic.",
  },
] as const

export const SUFFIX_REPRESENTATION_OPTIONS: readonly {
  id: SuffixRepresentation
  label: string
  description: string
}[] = [
  {
    id: "padded-inclusive",
    label: "Padded inclusive (S[n] = 0, len n+1)",
    description:
      "Default range-query form: includes A[i] at each index 0..n-1 with trailing sentinel S[n] = 0.",
  },
  {
    id: "inclusive",
    label: "Inclusive (len n)",
    description:
      "S[i] = sum(A[i..n-1]) for 0 <= i < n; right == n-1 skips subtraction (returns S[L]).",
  },
  {
    id: "exclusive",
    label: "Exclusive (len n)",
    description:
      "E[i] = sum(A[i+1..n-1]) with E[n-1] = 0; L == 0 requires A[0] + E[0] - E[R].",
  },
] as const

export const SUFFIX_EQUILIBRIUM_STRATEGY_OPTIONS: readonly {
  id: EquilibriumStrategy
  label: string
}[] = [
  { id: "optimized", label: "Optimized running left O(1) aux" },
  { id: "precomputed", label: "Precomputed P + S arrays O(n) aux" },
]

export const SUFFIX_PRODUCT_STRATEGY_OPTIONS: readonly {
  id: ProductStrategy
  label: string
}[] = [
  { id: "optimized", label: "Optimized output reuse O(1) aux" },
  { id: "two-buffer", label: "Educational L & R buffers O(n) aux" },
]

export function normalizeSuffixMode(raw?: string): SuffixSumMode {
  switch (raw) {
    case "construction":
    case "range-query":
    case "multiple-queries":
    case "suffix-average":
    case "frequency-suffix":
    case "prefix-suffix":
    case "equilibrium-index":
    case "equal-partition":
    case "minimum-partition-difference":
    case "product-except-self":
      return raw
    default:
      return "construction"
  }
}

export function normalizeSuffixRepresentation(
  raw?: string,
): SuffixRepresentation {
  if (raw === "inclusive") return "inclusive"
  if (raw === "exclusive") return "exclusive"
  return "padded-inclusive"
}

export function normalizeEquilibriumStrategy(
  raw?: string,
): EquilibriumStrategy {
  return raw === "precomputed" ? "precomputed" : "optimized"
}

export function normalizeEquilibriumTarget(raw?: string): EquilibriumTarget {
  return raw === "first" ? "first" : "all"
}

export function normalizeProductStrategy(raw?: string): ProductStrategy {
  return raw === "two-buffer" ? "two-buffer" : "optimized"
}

export function computeSuffixInputVersion(params: {
  mode: SuffixSumMode
  representation: SuffixRepresentation
  values: readonly number[]
  frequencyTarget?: number
  equilibriumStrategy?: EquilibriumStrategy
  productStrategy?: ProductStrategy
}): string {
  if (params.mode === "frequency-suffix") {
    return `suffix-freq:[${params.values.join(",")}]:t=${params.frequencyTarget ?? 0}`
  }
  if (params.mode === "equilibrium-index") {
    return `suffix-eq:${params.equilibriumStrategy ?? "optimized"}:[${params.values.join(",")}]`
  }
  if (params.mode === "product-except-self") {
    return `suffix-prod:${params.productStrategy ?? "optimized"}:[${params.values.join(",")}]`
  }
  if (params.mode === "prefix-suffix") {
    return `suffix-bi:[${params.values.join(",")}]`
  }
  return `suffix:${params.representation}:[${params.values.join(",")}]`
}

export function assertSafeSuffixInteger(value: number, context: string): number {
  return assertSafePrefixInteger(value, context)
}

export function assertSafeSuffixBigIntBits(
  value: bigint,
  context: string,
): bigint {
  const abs = value < 0n ? -value : value
  const bitLen = abs === 0n ? 1 : abs.toString(2).length
  if (bitLen > SUFFIX_SUM_INPUT_LIMITS.productMaxBitLength) {
    throw new Error(
      `Product magnitude exceeded ${SUFFIX_SUM_INPUT_LIMITS.productMaxBitLength}-bit safety budget during ${context}.`,
    )
  }
  return value
}

const safeIntSchema = z
  .number()
  .refine(
    (v) => Number.isFinite(v) && Number.isInteger(v) && Number.isSafeInteger(v),
    {
      message: "Value must be a finite safe integer.",
    },
  )

const rangeQuerySchema = z.object({
  id: z.string().min(1).max(64).default("q-1"),
  left: z.number().int(),
  right: z.number().int(),
})

const suffixSnapshotSchema = z.object({
  inputVersion: z.string().min(1),
  representation: z.enum(["inclusive", "exclusive", "padded-inclusive"]),
  logicalLength: z.number().int().min(0),
  direction: z.literal("reverse"),
  suffix: z.array(safeIntSchema),
  prefix: z.array(safeIntSchema).optional(),
  algorithmVersion: z.string().min(1),
  constructionMetrics: z.object({
    inputReads: z.number().int().min(0),
    suffixReads: z.number().int().min(0),
    additions: z.number().int().min(0),
    subtractions: z.number().int().min(0),
    suffixWrites: z.number().int().min(0),
    sentinelWrites: z.number().int().min(0),
    initializationWrites: z.number().int().min(0),
    allocatedSlots: z.number().int().min(0),
    equalityComparisons: z.number().int().min(0),
  }),
})

export const suffixSumInputSchema = z
  .object({
    values: z.array(safeIntSchema).max(SUFFIX_SUM_INPUT_LIMITS.maxLength),
    capacity: z
      .number()
      .int()
      .min(0)
      .max(SUFFIX_SUM_INPUT_LIMITS.maxCapacity)
      .optional(),
    mode: z
      .enum([
        "construction",
        "range-query",
        "multiple-queries",
        "suffix-average",
        "frequency-suffix",
        "prefix-suffix",
        "equilibrium-index",
        "equal-partition",
        "minimum-partition-difference",
        "product-except-self",
      ])
      .optional()
      .default("construction"),
    representation: z
      .enum(["inclusive", "exclusive", "padded-inclusive"])
      .optional()
      .default("padded-inclusive"),
    equilibriumStrategy: z
      .enum(["optimized", "precomputed"])
      .optional()
      .default("optimized"),
    equilibriumTarget: z
      .enum(["all", "first"])
      .optional()
      .default("all"),
    productStrategy: z
      .enum(["optimized", "two-buffer"])
      .optional()
      .default("optimized"),
    query: rangeQuerySchema.optional(),
    queries: z
      .array(rangeQuerySchema)
      .min(1)
      .max(SUFFIX_SUM_INPUT_LIMITS.maxQueries)
      .optional(),
    frequencyTarget: safeIntSchema.optional().default(2),
    splitBoundary: z.number().int().min(0).optional(),
    reusableSnapshot: suffixSnapshotSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const n = data.values.length
    if (data.capacity !== undefined && data.capacity < n) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Allocated capacity (${data.capacity}) cannot be less than logical length (${n}).`,
        path: ["capacity"],
      })
    }

    if (data.mode === "product-except-self") {
      if (n > SUFFIX_SUM_INPUT_LIMITS.productMaxLength) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Product Except Self is bounded to ${SUFFIX_SUM_INPUT_LIMITS.productMaxLength} elements (got ${n}).`,
          path: ["values"],
        })
      }
      data.values.forEach((v, idx) => {
        if (
          v < SUFFIX_SUM_INPUT_LIMITS.productMinValue ||
          v > SUFFIX_SUM_INPUT_LIMITS.productMaxValue
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Product Except Self value at index ${idx} (${v}) must be in [${SUFFIX_SUM_INPUT_LIMITS.productMinValue}, ${SUFFIX_SUM_INPUT_LIMITS.productMaxValue}].`,
            path: ["values", idx],
          })
        }
      })
    } else {
      data.values.forEach((v, idx) => {
        if (
          v < SUFFIX_SUM_INPUT_LIMITS.minValue ||
          v > SUFFIX_SUM_INPUT_LIMITS.maxValue
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Element at index ${idx} (${v}) must be in [${SUFFIX_SUM_INPUT_LIMITS.minValue}, ${SUFFIX_SUM_INPUT_LIMITS.maxValue}].`,
            path: ["values", idx],
          })
        }
      })
    }

    const checkRange = (
      q: { left: number; right: number },
      path: (string | number)[],
    ) => {
      if (n === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Cannot run a range query on an empty array (length 0).",
          path,
        })
        return
      }
      if (q.left < 0 || q.right < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Query bounds [${q.left}, ${q.right}] cannot be negative.`,
          path,
        })
      }
      if (q.right >= n || q.left >= n) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Query bounds [${q.left}, ${q.right}] exceed logical array bounds [0..${n - 1}].`,
          path,
        })
      }
      if (q.left > q.right) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid reversed range query [${q.left}, ${q.right}]: L must satisfy L <= R.`,
          path,
        })
      }
    }

    if (
      (data.mode === "range-query" ||
        data.mode === "suffix-average" ||
        data.mode === "frequency-suffix") &&
      data.query
    ) {
      checkRange(data.query, ["query"])
    }

    if (data.mode === "multiple-queries" && data.queries) {
      data.queries.forEach((q, idx) => {
        checkRange(q, ["queries", idx])
      })
    }

    if (data.splitBoundary !== undefined && data.splitBoundary > n) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Split boundary k = ${data.splitBoundary} must satisfy 0 <= k <= ${n}.`,
        path: ["splitBoundary"],
      })
    }

    if (data.reusableSnapshot) {
      const expectedVersion = computeSuffixInputVersion({
        mode: data.mode,
        representation: data.representation,
        values: data.values,
        frequencyTarget: data.frequencyTarget,
        equilibriumStrategy: data.equilibriumStrategy,
        productStrategy: data.productStrategy,
      })
      if (data.reusableSnapshot.inputVersion !== expectedVersion) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Stale suffix snapshot (${data.reusableSnapshot.inputVersion}) rejected against current input version (${expectedVersion}).`,
          path: ["reusableSnapshot"],
        })
      }
    }
  })

export type SuffixSumInput = z.input<typeof suffixSumInputSchema>
export type ParsedSuffixSumInput = z.output<typeof suffixSumInputSchema>
