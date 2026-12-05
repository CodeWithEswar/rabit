import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type { LinkedListState } from "../../../structures/linked-list/types"

export const CYCLE_REMOVAL_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultCycleEntryIndex: 2,
  defaultSeed: 20260407,
} as const

export const CYCLE_REMOVAL_VARIANTS = [
  {
    id: "remove-cycle",
    label: "Floyd + Tail Predecessor Repair",
    description:
      "Locate meeting point and entry with Floyd's algorithm, walk cycle to closing predecessor, set predecessor.next = null, and restore tail.",
  },
] as const

export const cycleRemovalInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .int()
        .min(CYCLE_REMOVAL_LIMITS.minValue)
        .max(CYCLE_REMOVAL_LIMITS.maxValue),
    )
    .min(CYCLE_REMOVAL_LIMITS.minNodes)
    .max(CYCLE_REMOVAL_LIMITS.maxNodes),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  cycleEnabled: z.boolean().default(true),
  cycleEntryIndex: z.number().int().nullable().optional(),
  confirmLinearizeCircular: z.boolean().optional(),
  topology: z.custom<LinkedListState>().optional(),
  seed: z.number().int().optional(),
})

export type CycleRemovalInput = z.infer<typeof cycleRemovalInputSchema>
