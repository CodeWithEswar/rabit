import { z } from "zod"
import { isCircularLinkedListKind } from "../../../structures/linked-list/allocator"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  LinkedListInsertionMode,
  LinkedListKind,
} from "../../../structures/linked-list/types"

export const LINKED_LIST_INSERTION_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultInsertValue: 25,
  defaultInsertIndex: 2,
  defaultTarget: 7,
  defaultSeed: 20260402,
} as const

export const LINKED_LIST_INSERTION_MODES: readonly {
  id: LinkedListInsertionMode
  label: string
  description: string
}[] = [
  {
    id: "head",
    label: "Insert at head",
    description: "Allocate a node and point its next link to the existing head in Θ(1).",
  },
  {
    id: "tail",
    label: "Insert at tail",
    description: "Append after maintained tail in Θ(1) and preserve circular boundary when circular.",
  },
  {
    id: "index",
    label: "Insert at index",
    description: "Insert at zero-based position p in [0, n] with minimal traversal.",
  },
  {
    id: "after-node",
    label: "Insert after selected node",
    description: "Insert immediately after a specific NodeId in Θ(1) given its reference.",
  },
  {
    id: "before-node",
    label: "Insert before selected node",
    description: "Insert before a specific NodeId (Θ(1) doubly via prev; O(n) singly predecessor scan).",
  },
  {
    id: "after-value",
    label: "Insert after first matching value",
    description: "Scan from head for the first matching value and splice after that node.",
  },
  {
    id: "before-value",
    label: "Insert before first matching value",
    description: "Scan from head for the first matching value and splice before that node.",
  },
  {
    id: "sorted",
    label: "Insert into sorted linear list",
    description: "Insert into a nondecreasing linear list after all values <= insertValue.",
  },
]

const INSERTION_MODE_SET = new Set<string>(
  LINKED_LIST_INSERTION_MODES.map((m) => m.id),
)

export function normalizeLinkedListInsertionMode(
  raw?: string | null,
): LinkedListInsertionMode {
  if (raw && INSERTION_MODE_SET.has(raw)) {
    return raw as LinkedListInsertionMode
  }
  return "head"
}

export const linkedListInsertionInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .int()
        .min(LINKED_LIST_INSERTION_LIMITS.minValue)
        .max(LINKED_LIST_INSERTION_LIMITS.maxValue),
    )
    .min(LINKED_LIST_INSERTION_LIMITS.minNodes)
    .max(LINKED_LIST_INSERTION_LIMITS.maxNodes),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  mode: z
    .enum([
      "head",
      "tail",
      "index",
      "before-node",
      "after-node",
      "before-value",
      "after-value",
      "sorted",
    ])
    .optional(),
  insertValue: z
    .number()
    .int()
    .min(LINKED_LIST_INSERTION_LIMITS.minValue)
    .max(LINKED_LIST_INSERTION_LIMITS.maxValue)
    .default(LINKED_LIST_INSERTION_LIMITS.defaultInsertValue),
  insertIndex: z.number().int().optional(),
  selectedNodeId: z.string().nullable().optional(),
  target: z
    .number()
    .int()
    .min(LINKED_LIST_INSERTION_LIMITS.minValue)
    .max(LINKED_LIST_INSERTION_LIMITS.maxValue)
    .optional(),
  useClosestEndpoint: z.boolean().optional(),
  seed: z.number().int().optional(),
})

export type LinkedListInsertionInput = z.infer<typeof linkedListInsertionInputSchema>

export function validateSortedInsertionPreconditions(
  values: readonly number[],
  kind: LinkedListKind,
): { ok: true } | { ok: false; code: string; message: string } {
  if (isCircularLinkedListKind(kind)) {
    return {
      ok: false,
      code: "UNSUPPORTED_TOPOLOGY",
      message: "Sorted insertion is restricted to linear singly or doubly linked lists.",
    }
  }
  for (let i = 1; i < values.length; i++) {
    if (values[i - 1]! > values[i]!) {
      return {
        ok: false,
        code: "UNSORTED_INPUT",
        message: `Sorted insertion requires nondecreasing values, but index ${i - 1} (${values[i - 1]}) > index ${i} (${values[i]}).`,
      }
    }
  }
  return { ok: true }
}
