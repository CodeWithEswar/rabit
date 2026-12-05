import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  FindMiddleNodePolicy,
  FindMiddleNodeStrategy,
  LinkedListKind,
  LinkedListState,
} from "../../../structures/linked-list/types"

export const FIND_MIDDLE_NODE_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultSeed: 20260405,
} as const

export const FIND_MIDDLE_NODE_STRATEGIES: readonly {
  id: FindMiddleNodeStrategy
  label: string
  description: string
}[] = [
  {
    id: "fast-slow",
    label: "Fast & Slow Pointers",
    description:
      "Advance slow by 1 link and fast by 2 cached links in one pass cleanly in Θ(n + 1) time and Θ(1) workspace.",
  },
  {
    id: "two-pass",
    label: "Two-Pass Counting",
    description:
      "Count nodes via a full next-reference pass, compute target index from policy, then walk forward from head.",
  },
]

export const FIND_MIDDLE_NODE_POLICIES: readonly {
  id: FindMiddleNodePolicy
  label: string
  description: string
}[] = [
  {
    id: "second",
    label: "Second Middle (n/2)",
    description: "For even lengths, returns index n / 2 (e.g. index 3 / value 40 on 6 items).",
  },
  {
    id: "first",
    label: "First Middle (n/2 - 1)",
    description: "For even lengths, returns index (n / 2) - 1 (e.g. index 2 / value 30 on 6 items).",
  },
]

export function normalizeFindMiddleStrategy(
  raw?: string | null,
): FindMiddleNodeStrategy {
  if (raw === "two-pass") return "two-pass"
  return "fast-slow"
}

export function normalizeFindMiddlePolicy(
  raw?: string | null,
): FindMiddleNodePolicy {
  if (raw === "first") return "first"
  return "second"
}

export function normalizeLinearLinkedListKind(
  raw?: string | null,
): Extract<LinkedListKind, "singly" | "doubly"> {
  return raw === "doubly" ? "doubly" : "singly"
}

export const findMiddleNodeInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .int()
        .min(FIND_MIDDLE_NODE_LIMITS.minValue)
        .max(FIND_MIDDLE_NODE_LIMITS.maxValue),
    )
    .min(FIND_MIDDLE_NODE_LIMITS.minNodes)
    .max(FIND_MIDDLE_NODE_LIMITS.maxNodes),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  strategy: z.enum(["fast-slow", "two-pass"]).optional(),
  policy: z.enum(["first", "second"]).default("second"),
  cycleEnabled: z.boolean().optional(),
  topology: z.custom<LinkedListState>().optional(),
  seed: z.number().int().optional(),
})

export type FindMiddleNodeInput = z.infer<typeof findMiddleNodeInputSchema>
