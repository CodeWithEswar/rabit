import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  IntersectionStrategy,
  MultiListState,
} from "../../../structures/linked-list/types"

export const INTERSECTION_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultSeed: 20260410,
} as const

export const INTERSECTION_STRATEGIES: readonly {
  id: IntersectionStrategy
  label: string
  description: string
}[] = [
  {
    id: "pointer-switching",
    label: "Pointer Switching (Θ(1) Space)",
    description:
      "Each pointer walks A then switches to B (or B to A) on null, equalizing prefix differences without counting lengths.",
  },
  {
    id: "length-alignment",
    label: "Length Alignment (Θ(1) Space)",
    description:
      "Counts actual chain lengths m and n, advances the longer cursor by |m - n|, then walks symmetrically.",
  },
  {
    id: "hash-set",
    label: "Visited Identity Set (Θ(m) Space)",
    description:
      "Records all NodeId identities of List A inside a hash set, then scans List B for the first shared identity.",
  },
]

export function normalizeIntersectionStrategy(
  raw?: string | null,
): IntersectionStrategy {
  if (raw === "length-alignment" || raw === "hash-set") return raw
  return "pointer-switching"
}

const valSchema = z
  .number()
  .int()
  .min(INTERSECTION_LIMITS.minValue)
  .max(INTERSECTION_LIMITS.maxValue)

export const intersectionInputSchema = z.object({
  prefixA: z.array(valSchema).max(INTERSECTION_LIMITS.maxNodes).default([4, 1]),
  prefixB: z.array(valSchema).max(INTERSECTION_LIMITS.maxNodes).default([5, 6, 1]),
  sharedSuffix: z.array(valSchema).max(INTERSECTION_LIMITS.maxNodes).default([8, 9]),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  strategy: z.enum(["pointer-switching", "length-alignment", "hash-set"]).optional(),
  multiList: z.custom<MultiListState>().optional(),
  seed: z.number().int().optional(),
})

export type IntersectionInput = z.infer<typeof intersectionInputSchema>
