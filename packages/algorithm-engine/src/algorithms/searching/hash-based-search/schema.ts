import { z } from "zod"
import type { HashCollisionStrategy } from "../../../structures/search/hash-search-state"
import { computeDefaultHashCapacity } from "../../../structures/search/hash-search-reducer"

export const HASH_SEARCH_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999999,
  maxValue: 999999,
  minCapacity: 3,
  maxCapacity: 64,
} as const

export const HASH_SEARCH_STRATEGIES: readonly {
  id: HashCollisionStrategy
  label: string
  description: string
}[] = [
  {
    id: "separate-chaining",
    label: "Separate chaining",
    description:
      "Append colliding keys to bucket chains so any number of collisions resolves locally inside bucket h(k).",
  },
  {
    id: "linear-probing",
    label: "Linear probing",
    description:
      "Store keys directly in an open-addressed table of slots m >= n, stepping (h(k) + i) mod m on collision.",
  },
] as const

export function normalizeHashSearchStrategy(
  strategy?: string,
): HashCollisionStrategy {
  return strategy === "linear-probing" ? "linear-probing" : "separate-chaining"
}

export function resolveHashTableCapacity(
  elementCount: number,
  strategy: HashCollisionStrategy,
  requestedCapacity?: number,
): number {
  const defaultCap = computeDefaultHashCapacity(elementCount)
  if (typeof requestedCapacity !== "number" || !Number.isFinite(requestedCapacity)) {
    return defaultCap
  }
  const clamped = Math.max(
    HASH_SEARCH_INPUT_LIMITS.minCapacity,
    Math.min(HASH_SEARCH_INPUT_LIMITS.maxCapacity, Math.trunc(requestedCapacity)),
  )
  return strategy === "linear-probing"
    ? Math.max(clamped, Math.max(1, elementCount))
    : clamped
}

export const hashSearchInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .finite()
        .int("Elements must be integers.")
        .min(HASH_SEARCH_INPUT_LIMITS.minValue)
        .max(HASH_SEARCH_INPUT_LIMITS.maxValue),
    )
    .min(HASH_SEARCH_INPUT_LIMITS.minArrayLength)
    .max(HASH_SEARCH_INPUT_LIMITS.maxArrayLength),
  target: z
    .number()
    .finite()
    .int("Target must be an integer.")
    .min(HASH_SEARCH_INPUT_LIMITS.minValue)
    .max(HASH_SEARCH_INPUT_LIMITS.maxValue),
  mode: z.enum(["separate-chaining", "linear-probing"]).default("separate-chaining"),
  capacity: z
    .number()
    .int()
    .min(HASH_SEARCH_INPUT_LIMITS.minCapacity)
    .max(HASH_SEARCH_INPUT_LIMITS.maxCapacity)
    .optional(),
})

export type HashSearchInput = z.infer<typeof hashSearchInputSchema>
