import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type { LinkedListDeletionMode } from "../../../structures/linked-list/types"

export const LINKED_LIST_DELETION_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultDeleteIndex: 2,
  defaultTarget: 7,
  defaultSeed: 20260403,
} as const

export const LINKED_LIST_DELETION_MODES: readonly {
  id: LinkedListDeletionMode
  label: string
  description: string
}[] = [
  {
    id: "head",
    label: "Delete head",
    description: "Unlink head, advance head = head.next, and release the removed node in Θ(1).",
  },
  {
    id: "tail",
    label: "Delete tail",
    description: "Unlink tail (Θ(n) predecessor discovery singly; Θ(1) via tail.prev doubly).",
  },
  {
    id: "index",
    label: "Delete at index",
    description: "Unlink the node at zero-based index p in [0, n - 1].",
  },
  {
    id: "selected-node",
    label: "Delete selected node",
    description: "Remove the chosen NodeId identity rather than a value-matched substitute.",
  },
  {
    id: "first-value",
    label: "Delete first matching value",
    description: "Scan forward, unlink the first node matching target, and stop immediately.",
  },
  {
    id: "all-values",
    label: "Delete all matching values",
    description: "Single-pass Θ(n) pointer sweep removing every node equal to target.",
  },
]

const DELETION_MODE_SET = new Set<string>(
  LINKED_LIST_DELETION_MODES.map((m) => m.id),
)

export function normalizeLinkedListDeletionMode(
  raw?: string | null,
): LinkedListDeletionMode {
  if (raw && DELETION_MODE_SET.has(raw)) {
    return raw as LinkedListDeletionMode
  }
  return "head"
}

export const linkedListDeletionInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .int()
        .min(LINKED_LIST_DELETION_LIMITS.minValue)
        .max(LINKED_LIST_DELETION_LIMITS.maxValue),
    )
    .min(LINKED_LIST_DELETION_LIMITS.minNodes)
    .max(LINKED_LIST_DELETION_LIMITS.maxNodes),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  mode: z
    .enum(["head", "tail", "index", "selected-node", "first-value", "all-values"])
    .optional(),
  deleteIndex: z.number().int().optional(),
  selectedNodeId: z.string().nullable().optional(),
  target: z
    .number()
    .int()
    .min(LINKED_LIST_DELETION_LIMITS.minValue)
    .max(LINKED_LIST_DELETION_LIMITS.maxValue)
    .optional(),
  seed: z.number().int().optional(),
})

export type LinkedListDeletionInput = z.infer<typeof linkedListDeletionInputSchema>
