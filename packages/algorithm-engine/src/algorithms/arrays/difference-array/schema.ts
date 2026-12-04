import { z } from "zod"
import type {
  DifferenceArrayMode,
  DifferenceRepresentation,
  EndpointConvention,
  RangeUpdateSpec,
  RectangleUpdateSpec,
} from "../../../structures/arrays/difference-array-state"

export const DIFFERENCE_ARRAY_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minCapacity: 0,
  maxCapacity: 256,
  minValue: -999_999,
  maxValue: 999_999,
  minDelta: -999_999,
  maxDelta: 999_999,
  maxUpdates: 128,
  maxMatrixRows: 32,
  maxMatrixCols: 32,
  maxRectangles: 128,
} as const

export const DIFFERENCE_MODE_OPTIONS: readonly {
  id: DifferenceArrayMode
  label: string
  description: string
}[] = [
  {
    id: "single-update",
    label: "Single range update",
    description:
      "Construct D, record two boundary writes D[L] += v and D[R+1] -= v in Θ(1), then reconstruct A'.",
  },
  {
    id: "construction",
    label: "Difference construction",
    description:
      "Compute adjacent differences D[0]=A[0], D[i]=A[i]-A[i-1] (and sentinel D[n]=-A[n-1] for padded).",
  },
  {
    id: "reconstruction",
    label: "Prefix reconstruction",
    description:
      "Recover updated or original values A'[i] = sum(D[0..i]) sequentially in Θ(n) time.",
  },
  {
    id: "multiple-updates",
    label: "Multiple overlapping updates",
    description:
      "Batch q overlapping updates into D in Θ(q) via superposition before reconstructing once in Θ(n).",
  },
  {
    id: "direct-comparison",
    label: "Direct vs Difference comparison",
    description:
      "Verify identical outputs while comparing Θ(sum k_i) direct element writes against Θ(n+q) difference writes.",
  },
  {
    id: "boundary-cancellation",
    label: "Boundary cancellation",
    description:
      "Visualize opposite/cancelling intervals and closed-signal zero-sum conservation.",
  },
  {
    id: "range-coverage",
    label: "Interval coverage",
    description:
      "Record +1 / -1 boundary counts on a zero baseline and reconstruct exact interval overlap at each index.",
  },
  {
    id: "maximum-overlap",
    label: "Maximum overlap",
    description:
      "Compute interval coverage, peak overlap value, maximizing indices, and contiguous peak segments.",
  },
  {
    id: "matrix-construction",
    label: "2D Matrix difference",
    description:
      "Construct zero-extended (m+1)×(n+1) 2D discrete differences with conceptual boundary tracking.",
  },
  {
    id: "matrix-update",
    label: "2D Rectangle update",
    description:
      "Apply 4-corner inclusion-exclusion updates (+v, -v, -v, +v) across arbitrary rectangles in Θ(1).",
  },
  {
    id: "matrix-reconstruction",
    label: "2D Matrix reconstruction",
    description:
      "Recover every logical cell via 2D prefix sums A'[r][c] = D[r][c] + top + left - diagonal.",
  },
] as const

export const DIFFERENCE_REPRESENTATION_OPTIONS: readonly {
  id: DifferenceRepresentation
  label: string
  description: string
}[] = [
  {
    id: "padded",
    label: "Sentinel-padded (n + 1, sum D = 0)",
    description:
      "Closed n+1 difference buffer with D[n] = -A[n-1] ensuring uniform D[L]+=v, D[R+1]-=v and ΣD = 0.",
  },
  {
    id: "standard",
    label: "Standard (n length)",
    description:
      "Logical n-slot difference buffer where R = n - 1 skips cancellation past the right boundary.",
  },
] as const

export const DIFFERENCE_ENDPOINT_OPTIONS: readonly {
  id: EndpointConvention
  label: string
  description: string
}[] = [
  {
    id: "inclusive",
    label: "Inclusive [L, R]",
    description:
      "Starts at L and cancels at R + 1; requires 0 <= L <= R < n.",
  },
  {
    id: "half-open",
    label: "Half-open [L, R)",
    description:
      "Starts at L and cancels at R; requires 0 <= L <= R <= n (L = R is a no-op).",
  },
] as const

export function normalizeDifferenceMode(raw?: string): DifferenceArrayMode {
  switch (raw) {
    case "construction":
    case "reconstruction":
    case "single-update":
    case "multiple-updates":
    case "direct-comparison":
    case "boundary-cancellation":
    case "range-coverage":
    case "maximum-overlap":
    case "matrix-construction":
    case "matrix-update":
    case "matrix-reconstruction":
      return raw
    default:
      return "single-update"
  }
}

export function normalizeDifferenceRepresentation(
  raw?: string,
): DifferenceRepresentation {
  return raw === "standard" ? "standard" : "padded"
}

export function normalizeDifferenceEndpointConvention(
  raw?: string,
): EndpointConvention {
  return raw === "half-open" ? "half-open" : "inclusive"
}

export function isMatrixDifferenceMode(mode: DifferenceArrayMode): boolean {
  return (
    mode === "matrix-construction" ||
    mode === "matrix-update" ||
    mode === "matrix-reconstruction"
  )
}

export function assertSafeDifferenceInteger(
  value: number,
  context: string,
): number {
  if (!Number.isSafeInteger(value)) {
    throw new Error(
      `Unsafe integer overflow or non-integer detected during ${context}: ${value}.`,
    )
  }
  return value
}

export function computeDifferenceInputVersion(params: {
  mode: DifferenceArrayMode
  representation: DifferenceRepresentation
  values: readonly number[]
  matrix?: readonly (readonly number[])[]
}): string {
  if (isMatrixDifferenceMode(params.mode)) {
    return `matrix:${JSON.stringify(params.matrix ?? [])}`
  }
  return `${params.representation}:[${params.values.join(",")}]`
}

export function resolveRangeEndpoints(params: {
  left: number
  right: number
  logicalLength: number
  convention: EndpointConvention
}):
  | {
      valid: true
      isNoop: boolean
      startIndex: number
      cancelSlotIndex: number
      inclusiveRight: number | null
      affectedCount: number
    }
  | {
      valid: false
      reason: string
    } {
  const { left, right, logicalLength, convention } = params
  if (!Number.isSafeInteger(left) || !Number.isSafeInteger(right)) {
    return {
      valid: false,
      reason: `Endpoints [${left}, ${right}] must be finite safe integers.`,
    }
  }
  if (convention === "inclusive") {
    if (logicalLength === 0) {
      return {
        valid: false,
        reason: `Cannot apply non-empty inclusive update [${left}, ${right}] on an empty array (n = 0).`,
      }
    }
    if (left < 0 || right >= logicalLength || left > right) {
      return {
        valid: false,
        reason: `Inclusive endpoints [${left}, ${right}] violate 0 <= L <= R < ${logicalLength}.`,
      }
    }
    return {
      valid: true,
      isNoop: false,
      startIndex: left,
      cancelSlotIndex: right + 1,
      inclusiveRight: right,
      affectedCount: right - left + 1,
    }
  }

  if (left < 0 || right > logicalLength || left > right) {
    return {
      valid: false,
      reason: `Half-open endpoints [${left}, ${right}) violate 0 <= L <= R <= ${logicalLength}.`,
    }
  }
  if (left === right) {
    return {
      valid: true,
      isNoop: true,
      startIndex: left,
      cancelSlotIndex: right,
      inclusiveRight: null,
      affectedCount: 0,
    }
  }
  return {
    valid: true,
    isNoop: false,
    startIndex: left,
    cancelSlotIndex: right,
    inclusiveRight: right - 1,
    affectedCount: right - left,
  }
}

export function validateRectangleSpec(params: {
  rectangle: RectangleUpdateSpec
  rows: number
  cols: number
}): { valid: true; affectedCells: number } | { valid: false; reason: string } {
  const { rectangle, rows, cols } = params
  const { r1, c1, r2, c2, delta } = rectangle
  if (rows <= 0 || cols <= 0) {
    return {
      valid: false,
      reason: `Cannot apply rectangle update on an empty ${rows}×${cols} matrix.`,
    }
  }
  if (
    !Number.isSafeInteger(r1) ||
    !Number.isSafeInteger(c1) ||
    !Number.isSafeInteger(r2) ||
    !Number.isSafeInteger(c2) ||
    !Number.isSafeInteger(delta)
  ) {
    return {
      valid: false,
      reason: "Rectangle coordinates and delta must be finite safe integers.",
    }
  }
  if (
    delta < DIFFERENCE_ARRAY_INPUT_LIMITS.minDelta ||
    delta > DIFFERENCE_ARRAY_INPUT_LIMITS.maxDelta
  ) {
    return {
      valid: false,
      reason: `Rectangle delta (${delta}) must lie within [-999999, 999999].`,
    }
  }
  if (r1 < 0 || r2 >= rows || r1 > r2) {
    return {
      valid: false,
      reason: `Rectangle row bounds [${r1}, ${r2}] violate 0 <= r1 <= r2 < ${rows}.`,
    }
  }
  if (c1 < 0 || c2 >= cols || c1 > c2) {
    return {
      valid: false,
      reason: `Rectangle column bounds [${c1}, ${c2}] violate 0 <= c1 <= c2 < ${cols}.`,
    }
  }
  return {
    valid: true,
    affectedCells: (r2 - r1 + 1) * (c2 - c1 + 1),
  }
}

const safeIntSchema = z
  .number()
  .refine(
    (v) => Number.isFinite(v) && Number.isInteger(v) && Number.isSafeInteger(v),
    {
      message: "Value must be a finite safe integer.",
    },
  )

const rangeUpdateSchema = z.object({
  id: z.string().min(1).max(64),
  left: safeIntSchema,
  right: safeIntSchema,
  delta: safeIntSchema
    .min(DIFFERENCE_ARRAY_INPUT_LIMITS.minDelta)
    .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxDelta),
  label: z.string().max(64).optional(),
  enabled: z.boolean().optional(),
})

const rectangleUpdateSchema = z.object({
  id: z.string().min(1).max(64),
  r1: safeIntSchema,
  c1: safeIntSchema,
  r2: safeIntSchema,
  c2: safeIntSchema,
  delta: safeIntSchema
    .min(DIFFERENCE_ARRAY_INPUT_LIMITS.minDelta)
    .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxDelta),
  enabled: z.boolean().optional(),
})

export const differenceArrayInputSchema = z
  .object({
    mode: z
      .enum([
        "construction",
        "reconstruction",
        "single-update",
        "multiple-updates",
        "direct-comparison",
        "boundary-cancellation",
        "range-coverage",
        "maximum-overlap",
        "matrix-construction",
        "matrix-update",
        "matrix-reconstruction",
      ])
      .default("single-update"),
    representation: z.enum(["standard", "padded"]).default("padded"),
    endpointConvention: z
      .enum(["inclusive", "half-open"])
      .default("inclusive"),
    values: z
      .array(
        safeIntSchema
          .min(DIFFERENCE_ARRAY_INPUT_LIMITS.minValue)
          .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxValue),
      )
      .min(DIFFERENCE_ARRAY_INPUT_LIMITS.minArrayLength)
      .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxArrayLength),
    capacity: safeIntSchema
      .min(DIFFERENCE_ARRAY_INPUT_LIMITS.minCapacity)
      .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxCapacity)
      .optional(),
    updates: z
      .array(rangeUpdateSchema)
      .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxUpdates)
      .optional(),
    deferredReconstruction: z.boolean().default(true),
    reconstructAtEnd: z.boolean().default(true),
    rejectInvalidNonMutating: z.boolean().default(false),
    verifySentinelAfterReconstruction: z.boolean().default(false),
    undoLastApplied: z.boolean().default(false),
    redoLastUndone: z.boolean().default(false),
    matrix: z
      .array(
        z
          .array(
            safeIntSchema
              .min(DIFFERENCE_ARRAY_INPUT_LIMITS.minValue)
              .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxValue),
          )
          .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxMatrixCols),
      )
      .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxMatrixRows)
      .optional(),
    rectangles: z
      .array(rectangleUpdateSchema)
      .max(DIFFERENCE_ARRAY_INPUT_LIMITS.maxRectangles)
      .optional(),
    reusableSnapshot: z
      .object({
        inputVersion: z.string(),
        logicalLength: safeIntSchema.min(0),
        representation: z.enum(["standard", "padded"]),
        difference: z.array(safeIntSchema),
        appliedUpdateVersion: z.string(),
        reconstructionVersion: z.string(),
        algorithmVersion: safeIntSchema.min(1),
      })
      .optional(),
    reusableMatrixSnapshot: z
      .object({
        inputVersion: z.string(),
        rows: safeIntSchema.min(0),
        cols: safeIntSchema.min(0),
        differenceMatrix: z.array(z.array(safeIntSchema)),
        appliedUpdateVersion: z.string(),
        reconstructionVersion: z.string(),
        algorithmVersion: safeIntSchema.min(1),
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

    if (isMatrixDifferenceMode(data.mode)) {
      const mat = data.matrix ?? []
      if (mat.length === 0 || (mat[0]?.length ?? 0) === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["matrix"],
          message: "Matrix difference mode requires a non-empty rectangular matrix (1..32 rows × 1..32 cols).",
        })
        return
      }
      const cols = mat[0]!.length
      for (let r = 1; r < mat.length; r++) {
        if (mat[r]!.length !== cols) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["matrix", r],
            message: `Matrix row ${r} has length ${mat[r]!.length}, expected ${cols} for rectangular matrix.`,
          })
          return
        }
      }
      if (!data.rejectInvalidNonMutating && data.rectangles) {
        for (let i = 0; i < data.rectangles.length; i++) {
          const rect = data.rectangles[i]!
          if (rect.enabled === false) continue
          const check = validateRectangleSpec({
            rectangle: rect,
            rows: mat.length,
            cols,
          })
          if (!check.valid) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["rectangles", i],
              message: check.reason,
            })
          }
        }
      }
      return
    }

    if (!data.rejectInvalidNonMutating && data.updates) {
      const n = data.values.length
      for (let i = 0; i < data.updates.length; i++) {
        const upd = data.updates[i]!
        if (upd.enabled === false) continue
        const check = resolveRangeEndpoints({
          left: upd.left,
          right: upd.right,
          logicalLength: n,
          convention: data.endpointConvention,
        })
        if (!check.valid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["updates", i],
            message: check.reason,
          })
        }
      }
    }
  })

export type DifferenceArrayInput = z.infer<typeof differenceArrayInputSchema>
export type ValidatedRangeUpdate = RangeUpdateSpec
export type ValidatedRectangleUpdate = RectangleUpdateSpec
