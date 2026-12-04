import { z } from "zod"
import type {
  PrefixRepresentation,
  PrefixSubarrayStrategy,
  PrefixSumMode,
  RangeQuerySpec,
  RectangleQuerySpec,
} from "../../../structures/arrays/prefix-sum-state"

export const PREFIX_SUM_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minCapacity: 0,
  maxCapacity: 256,
  minValue: -999_999,
  maxValue: 999_999,
  maxQueries: 128,
  maxMatrixRows: 32,
  maxMatrixCols: 32,
} as const

export const PREFIX_SUM_MODE_OPTIONS: readonly {
  id: PrefixSumMode
  label: string
  description: string
}[] = [
  {
    id: "range-query",
    label: "Range query",
    description:
      "Build P once in Θ(n) and answer inclusive or exclusive O(1) range sum queries [L, R].",
  },
  {
    id: "construction",
    label: "Prefix construction",
    description:
      "Step through cumulative prefix array construction P[i] without executing queries.",
  },
  {
    id: "multiple-queries",
    label: "Multiple queries",
    description:
      "Preprocess once and evaluate a batch of immutable range queries against the same snapshot.",
  },
  {
    id: "range-average",
    label: "Range average",
    description:
      "Compute (P[R+1] - P[L]) / (R - L + 1) while preserving exact numerator and length.",
  },
  {
    id: "frequency-prefix",
    label: "Frequency prefix",
    description:
      "Count cumulative occurrences of a target value via indicator 1/0 prefix sums.",
  },
  {
    id: "subarray-sum",
    label: "Subarray sum equals K",
    description:
      "Count nonempty contiguous subarrays summing to K using Prefix + Frequency Map or O(n²) enumeration.",
  },
  {
    id: "matrix-prefix",
    label: "2D Matrix & rectangle",
    description:
      "Build (r+1)×(c+1) zero-padded matrix prefixes and query rectangles via inclusion-exclusion.",
  },
] as const

export const PREFIX_SUM_REPRESENTATION_OPTIONS: readonly {
  id: PrefixRepresentation
  label: string
  description: string
}[] = [
  {
    id: "exclusive",
    label: "Exclusive (n+1 sentinel 0)",
    description:
      "P[0] = 0 and P[i] sums the first i elements; every query uses uniform P[R+1] - P[L].",
  },
  {
    id: "inclusive",
    label: "Inclusive (n length)",
    description:
      "P[i] = sum(A[0..i]); queries use P[R] when L = 0 or P[R] - P[L - 1] when L > 0.",
  },
] as const

export const PREFIX_SUBARRAY_STRATEGY_OPTIONS: readonly {
  id: PrefixSubarrayStrategy
  label: string
  description: string
}[] = [
  {
    id: "optimized-map",
    label: "Hash-map frequency O(n)",
    description:
      "Single-pass running prefix with freq[0] = 1 and lookup-before-insertion for Θ(n) expected time.",
  },
  {
    id: "quadratic-prefix",
    label: "Quadratic prefix O(n²)",
    description:
      "Build exclusive prefix P and evaluate all n(n+1)/2 candidate intervals [left..right].",
  },
] as const

export function normalizePrefixMode(raw?: string): PrefixSumMode {
  switch (raw) {
    case "construction":
    case "range-query":
    case "multiple-queries":
    case "range-average":
    case "frequency-prefix":
    case "subarray-sum":
    case "matrix-prefix":
      return raw
    default:
      return "range-query"
  }
}

export function normalizePrefixRepresentation(
  raw?: string,
): PrefixRepresentation {
  return raw === "inclusive" ? "inclusive" : "exclusive"
}

export function normalizeSubarrayStrategy(
  raw?: string,
): PrefixSubarrayStrategy {
  return raw === "quadratic-prefix" ? "quadratic-prefix" : "optimized-map"
}

export function assertSafePrefixInteger(value: number, context: string): number {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Unsafe integer overflow or non-integer detected during ${context}: ${value}.`)
  }
  return value
}

export function computePrefixInputVersion(params: {
  mode: PrefixSumMode
  representation: PrefixRepresentation
  values: readonly number[]
  frequencyTarget?: number
  matrix?: readonly (readonly number[])[]
}): string {
  if (params.mode === "matrix-prefix") {
    return `matrix:${JSON.stringify(params.matrix ?? [])}`
  }
  if (params.mode === "frequency-prefix") {
    return `freq:[${params.values.join(",")}]:t=${params.frequencyTarget ?? 0}`
  }
  return `${params.representation}:[${params.values.join(",")}]`
}

const safeIntSchema = z
  .number()
  .refine((v) => Number.isFinite(v) && Number.isInteger(v) && Number.isSafeInteger(v), {
    message: "Value must be a finite safe integer.",
  })

const rangeQuerySchema = z.object({
  id: z.string().min(1).max(64),
  left: safeIntSchema.min(0),
  right: safeIntSchema.min(0),
})

const rectangleQuerySchema = z.object({
  id: z.string().min(1).max(64),
  top: safeIntSchema.min(0),
  left: safeIntSchema.min(0),
  bottom: safeIntSchema.min(0),
  right: safeIntSchema.min(0),
})

export const prefixSumInputSchema = z
  .object({
    mode: z
      .enum([
        "construction",
        "range-query",
        "multiple-queries",
        "range-average",
        "frequency-prefix",
        "subarray-sum",
        "matrix-prefix",
      ])
      .default("range-query"),
    representation: z.enum(["inclusive", "exclusive"]).default("exclusive"),
    values: z
      .array(
        safeIntSchema
          .min(PREFIX_SUM_INPUT_LIMITS.minValue)
          .max(PREFIX_SUM_INPUT_LIMITS.maxValue),
      )
      .min(PREFIX_SUM_INPUT_LIMITS.minArrayLength)
      .max(PREFIX_SUM_INPUT_LIMITS.maxArrayLength),
    capacity: safeIntSchema
      .min(PREFIX_SUM_INPUT_LIMITS.minCapacity)
      .max(PREFIX_SUM_INPUT_LIMITS.maxCapacity)
      .optional(),
    query: rangeQuerySchema.optional(),
    queries: z
      .array(rangeQuerySchema)
      .min(1)
      .max(PREFIX_SUM_INPUT_LIMITS.maxQueries)
      .optional(),
    frequencyTarget: safeIntSchema
      .min(PREFIX_SUM_INPUT_LIMITS.minValue)
      .max(PREFIX_SUM_INPUT_LIMITS.maxValue)
      .optional(),
    targetK: safeIntSchema.optional(),
    subarrayStrategy: z
      .enum(["optimized-map", "quadratic-prefix"])
      .optional(),
    matrix: z
      .array(
        z
          .array(
            safeIntSchema
              .min(PREFIX_SUM_INPUT_LIMITS.minValue)
              .max(PREFIX_SUM_INPUT_LIMITS.maxValue),
          )
          .max(PREFIX_SUM_INPUT_LIMITS.maxMatrixCols),
      )
      .max(PREFIX_SUM_INPUT_LIMITS.maxMatrixRows)
      .optional(),
    rectangle: rectangleQuerySchema.optional(),
    reusableSnapshot: z
      .object({
        inputVersion: z.string(),
        representation: z.enum(["inclusive", "exclusive"]),
        logicalLength: safeIntSchema.min(0),
        prefix: z.array(safeIntSchema),
      })
      .optional(),
    reusableMatrixSnapshot: z
      .object({
        inputVersion: z.string(),
        rows: safeIntSchema.min(0),
        cols: safeIntSchema.min(0),
        prefix: z.array(z.array(safeIntSchema)),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    const cap = data.capacity ?? data.values.length
    if (cap < data.values.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["capacity"],
        message: `Array capacity (${cap}) cannot be smaller than logical length (${data.values.length}).`,
      })
    }

    if (data.mode === "matrix-prefix") {
      const mat = data.matrix ?? []
      if (mat.length > 0) {
        const expectedCols = mat[0]!.length
        for (let r = 1; r < mat.length; r++) {
          if (mat[r]!.length !== expectedCols) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["matrix", r],
              message: `Ragged matrix rejected: row ${r} has ${mat[r]!.length} columns, expected ${expectedCols}.`,
            })
            break
          }
        }
      }
      if (data.rectangle) {
        const rows = mat.length
        const cols = rows === 0 ? 0 : (mat[0]?.length ?? 0)
        if (rows === 0 || cols === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["rectangle"],
            message: "Cannot execute rectangle query on an empty matrix.",
          })
        } else {
          const { top, left, bottom, right } = data.rectangle
          if (top < 0 || bottom >= rows || top > bottom) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["rectangle"],
              message: `Invalid row bounds [${top}, ${bottom}] for matrix with ${rows} rows.`,
            })
          }
          if (left < 0 || right >= cols || left > right) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["rectangle"],
              message: `Invalid column bounds [${left}, ${right}] for matrix with ${cols} columns.`,
            })
          }
        }
      }
      return
    }

    const queryList: RangeQuerySpec[] =
      data.mode === "multiple-queries"
        ? (data.queries ?? [])
        : data.query
          ? [data.query]
          : []

    if (
      (data.mode === "range-query" ||
        data.mode === "multiple-queries" ||
        data.mode === "range-average" ||
        data.mode === "frequency-prefix") &&
      data.values.length === 0 &&
      queryList.length > 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [data.mode === "multiple-queries" ? "queries" : "query"],
        message: "Empty array cannot execute a nonempty range query.",
      })
      return
    }

    for (let idx = 0; idx < queryList.length; idx++) {
      const q = queryList[idx]!
      if (q.left > q.right) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [data.mode === "multiple-queries" ? "queries" : "query", idx],
          message: `Reversed query range [${q.left}, ${q.right}] rejected (left must be <= right).`,
        })
      }
      if (data.values.length > 0 && (q.left < 0 || q.right >= data.values.length)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [data.mode === "multiple-queries" ? "queries" : "query", idx],
          message: `Out-of-bounds query [${q.left}, ${q.right}] for array length ${data.values.length}.`,
        })
      }
    }
  })

export type PrefixSumInput = z.input<typeof prefixSumInputSchema>
export type NormalizedPrefixSumInput = z.output<typeof prefixSumInputSchema>

export type {
  PrefixRepresentation,
  PrefixSubarrayStrategy,
  PrefixSumMode,
  RangeQuerySpec,
  RectangleQuerySpec,
}
