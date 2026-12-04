import { z } from "zod"
import type {
  RotationDirection,
  RotationStrategy,
} from "../../../structures/arrays/array-rotation-state"
import { ARRAY_STORAGE_LIMITS } from "../../../structures/arrays/array-storage"

export const ARRAY_ROTATION_INPUT_LIMITS = {
  ...ARRAY_STORAGE_LIMITS,
  minDistance: -1_000_000_000,
  maxDistance: 1_000_000_000,
  defaultCapacity: 8,
  defaultDistance: 3,
} as const

export const ROTATION_DIRECTION_OPTIONS: readonly {
  id: RotationDirection
  label: string
  description: string
}[] = [
  {
    id: "left",
    label: "Left rotation",
    description: "Shifts circular order counterclockwise so elements move toward lower indices.",
  },
  {
    id: "right",
    label: "Right rotation",
    description: "Shifts circular order clockwise so elements move toward higher indices.",
  },
] as const

export const ROTATION_STRATEGY_OPTIONS: readonly {
  id: RotationStrategy
  label: string
  description: string
}[] = [
  {
    id: "reversal",
    label: "Three-reversal algorithm",
    description: "Applies 3 in-place range reversals in Θ(n) time and Θ(1) auxiliary space.",
  },
  {
    id: "juggling",
    label: "Juggling (GCD cycles)",
    description: "Moves elements along gcd(n, d) disjoint cycles using one O(1) temp register in Θ(n) writes.",
  },
  {
    id: "auxiliary-buffer",
    label: "Auxiliary buffer copy",
    description: "Allocates output buffer B[C] preserving input A untouched in Θ(C + n) time.",
  },
  {
    id: "repeated-shift",
    label: "Repeated single shift",
    description: "Performs k sequential 1-step shifts in Θ(nk) worst-case Θ(n²) time and Θ(1) space.",
  },
] as const

export function normalizeRotationDirection(raw?: string): RotationDirection {
  return raw === "right" ? "right" : "left"
}

export function normalizeRotationStrategy(raw?: string): RotationStrategy {
  if (raw === "juggling") return "juggling"
  if (raw === "auxiliary-buffer") return "auxiliary-buffer"
  if (raw === "repeated-shift") return "repeated-shift"
  return "reversal"
}

export const arrayRotationInputSchema = z
  .object({
    values: z
      .array(
        z
          .number()
          .finite("Array elements must be finite numbers.")
          .int("Array Rotation expects integer element values.")
          .min(
            ARRAY_ROTATION_INPUT_LIMITS.minValue,
            `Values must be >= ${ARRAY_ROTATION_INPUT_LIMITS.minValue}.`,
          )
          .max(
            ARRAY_ROTATION_INPUT_LIMITS.maxValue,
            `Values must be <= ${ARRAY_ROTATION_INPUT_LIMITS.maxValue}.`,
          ),
      )
      .min(ARRAY_ROTATION_INPUT_LIMITS.minArrayLength)
      .max(
        ARRAY_ROTATION_INPUT_LIMITS.maxArrayLength,
        `Logical array length cannot exceed ${ARRAY_ROTATION_INPUT_LIMITS.maxArrayLength}.`,
      ),
    capacity: z
      .number()
      .finite("Capacity must be finite.")
      .int("Capacity must be an integer.")
      .min(0, "Capacity cannot be negative.")
      .max(
        ARRAY_ROTATION_INPUT_LIMITS.maxCapacity,
        `Capacity cannot exceed ${ARRAY_ROTATION_INPUT_LIMITS.maxCapacity}.`,
      )
      .optional(),
    distance: z
      .number()
      .finite("Rotation distance must be finite.")
      .int("Rotation distance must be an integer.")
      .min(
        ARRAY_ROTATION_INPUT_LIMITS.minDistance,
        `Rotation distance must be >= ${ARRAY_ROTATION_INPUT_LIMITS.minDistance}.`,
      )
      .max(
        ARRAY_ROTATION_INPUT_LIMITS.maxDistance,
        `Rotation distance must be <= ${ARRAY_ROTATION_INPUT_LIMITS.maxDistance}.`,
      ),
    direction: z.enum(["left", "right"]).default("left"),
    strategy: z
      .enum(["repeated-shift", "auxiliary-buffer", "reversal", "juggling"])
      .default("reversal"),
  })
  .superRefine((val, ctx) => {
    const n = val.values.length
    const capacity =
      val.capacity ?? Math.max(n, ARRAY_ROTATION_INPUT_LIMITS.defaultCapacity)
    if (capacity < n) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["capacity"],
        message: `Allocated capacity (${capacity}) cannot be smaller than logical length (${n}).`,
      })
    }
  })

export interface ArrayRotationInput {
  values: number[]
  capacity?: number
  distance: number
  direction: RotationDirection
  strategy: RotationStrategy
}
