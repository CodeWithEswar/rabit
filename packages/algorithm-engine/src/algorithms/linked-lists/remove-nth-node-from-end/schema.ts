import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  LinkedListState,
  RemoveNthStrategy,
} from "../../../structures/linked-list/types"

export const REMOVE_NTH_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultN: 2,
  defaultSeed: 20260409,
} as const

export const REMOVE_NTH_STRATEGIES: readonly {
  id: RemoveNthStrategy
  label: string
  description: string
}[] = [
  {
    id: "one-pass",
    label: "One-Pass Fixed-Gap Pointers",
    description:
      "Advance fast by N links first so fast - slow = N; advance both in lockstep until fast reaches tail.",
  },
  {
    id: "two-pass",
    label: "Two-Pass Length Counting",
    description:
      "Count total length L in pass 1, compute zero-based target L - N, then unlink at predecessor in pass 2.",
  },
]

export function normalizeRemoveNthStrategy(raw?: string | null): RemoveNthStrategy {
  if (raw === "two-pass") return "two-pass"
  return "one-pass"
}

export const removeNthNodeInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .int()
        .min(REMOVE_NTH_LIMITS.minValue)
        .max(REMOVE_NTH_LIMITS.maxValue),
    )
    .max(REMOVE_NTH_LIMITS.maxNodes)
    .default([10, 20, 30, 40, 50]),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  requestedN: z.number().default(REMOVE_NTH_LIMITS.defaultN),
  strategy: z.enum(["one-pass", "two-pass"]).optional(),
  listState: z.custom<LinkedListState>().optional(),
  seed: z.number().int().optional(),
})

export type RemoveNthNodeInput = z.infer<typeof removeNthNodeInputSchema>
