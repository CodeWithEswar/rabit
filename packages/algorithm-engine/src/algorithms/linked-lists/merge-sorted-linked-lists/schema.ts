import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  MergeStrategy,
  MultiListState,
} from "../../../structures/linked-list/types"

export const MERGE_SORTED_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultSeed: 20260408,
} as const

export const MERGE_SORTED_STRATEGIES: readonly {
  id: MergeStrategy
  label: string
  description: string
}[] = [
  {
    id: "iterative",
    label: "Iterative Reference Merge",
    description:
      "Sentinel-free in-place reference rewiring across disjoint A and B chains (0 allocations, Θ(1) extra space).",
  },
  {
    id: "recursive",
    label: "Recursive Merge (Call Stack)",
    description:
      "Divide-and-rewire recursive merge displaying live call frames and unwinding assignments (Θ(c + 1) stack space).",
  },
  {
    id: "copy",
    label: "Copy-Based Merge (Allocating)",
    description:
      "Educational comparison that preserves inputs A and B by allocating m + n new output nodes with provenance links.",
  },
]

export function normalizeMergeStrategy(raw?: string | null): MergeStrategy {
  if (raw === "recursive" || raw === "copy") return raw
  return "iterative"
}

const nodeValueSchema = z
  .number()
  .int()
  .min(MERGE_SORTED_LIMITS.minValue)
  .max(MERGE_SORTED_LIMITS.maxValue)

export const mergeSortedLinkedListsInputSchema = z.object({
  valuesA: z.array(nodeValueSchema).max(MERGE_SORTED_LIMITS.maxNodes).default([1, 3, 5, 7]),
  valuesB: z.array(nodeValueSchema).max(MERGE_SORTED_LIMITS.maxNodes).default([2, 4, 6, 8]),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  strategy: z.enum(["iterative", "recursive", "copy"]).optional(),
  multiList: z.custom<MultiListState>().optional(),
  seed: z.number().int().optional(),
})

export type MergeSortedLinkedListsInput = z.infer<
  typeof mergeSortedLinkedListsInputSchema
>
