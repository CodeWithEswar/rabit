import { z } from "zod"
import type { InputPresetId } from "../../../core/contracts"
import { linkedListSupportsPrev } from "../../../structures/linked-list/allocator"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  LinkedListKind,
  LinkedListState,
  LinkedListTraversalDirection,
  LinkedListTraversalOperation,
} from "../../../structures/linked-list/types"

export const LINKED_LIST_TRAVERSAL_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  minVisitLimit: 0,
  maxVisitLimit: LINKED_LIST_CONSTRAINTS.maxNodes,
  defaultVisitLimit: 3,
  defaultTarget: 7,
  defaultSeed: 20260401,
} as const

export const LINKED_LIST_KINDS: readonly {
  id: LinkedListKind
  label: string
  shortLabel: string
  description: string
  supportsPrev: boolean
  isCircular: boolean
}[] = [
  {
    id: "singly",
    label: "Singly Linked",
    shortLabel: "Singly",
    description: "Forward-only next pointers terminating at tail.next = null.",
    supportsPrev: false,
    isCircular: false,
  },
  {
    id: "doubly",
    label: "Doubly Linked",
    shortLabel: "Doubly",
    description:
      "Bidirectional next and prev pointers with head.prev = null and tail.next = null.",
    supportsPrev: true,
    isCircular: false,
  },
  {
    id: "circular-singly",
    label: "Circular Singly Linked",
    shortLabel: "Circular Singly",
    description: "Closed forward ring where tail.next references head (no null terminator).",
    supportsPrev: false,
    isCircular: true,
  },
  {
    id: "circular-doubly",
    label: "Circular Doubly Linked",
    shortLabel: "Circular Doubly",
    description: "Closed bidirectional ring where tail.next = head and head.prev = tail.",
    supportsPrev: true,
    isCircular: true,
  },
]

export const LINKED_LIST_TRAVERSAL_DIRECTIONS: readonly {
  id: LinkedListTraversalDirection
  label: string
  description: string
}[] = [
  {
    id: "forward",
    label: "Forward (head → next)",
    description: "Start at head and follow node.next references.",
  },
  {
    id: "backward",
    label: "Backward (tail → prev)",
    description: "Start at tail and follow node.prev references (requires prev pointers).",
  },
]

export const LINKED_LIST_TRAVERSAL_OPERATIONS: readonly {
  id: LinkedListTraversalOperation
  label: string
  description: string
}[] = [
  {
    id: "visit",
    label: "Forward / visit values",
    description: "Visit every reachable node in pointer order and collect values.",
  },
  {
    id: "bounded",
    label: "Bounded traversal (limit k)",
    description: "Visit at most k nodes and stop before reading the k-th outgoing reference.",
  },
  {
    id: "sum",
    label: "Sum",
    description: "Accumulate the signed integer sum of visited node values.",
  },
  {
    id: "count",
    label: "Count",
    description: "Count visited nodes purely via references without reading node values.",
  },
  {
    id: "min",
    label: "Minimum",
    description: "Find minimum node value and first matching node identity.",
  },
  {
    id: "max",
    label: "Maximum",
    description: "Find maximum node value and first matching node identity.",
  },
  {
    id: "average",
    label: "Average",
    description: "Accumulate sum and count, performing one final division when count > 0.",
  },
  {
    id: "frequency",
    label: "Frequency",
    description: "Count occurrences of target value and collect matching node IDs.",
  },
  {
    id: "first-occurrence",
    label: "First occurrence",
    description: "Stop immediately upon matching target without reading outgoing pointer.",
  },
]

const linkedListKindSchema = z.enum([
  "singly",
  "doubly",
  "circular-singly",
  "circular-doubly",
])

const traversalDirectionSchema = z.enum(["forward", "backward"])

const traversalOperationSchema = z.enum([
  "visit",
  "sum",
  "count",
  "min",
  "max",
  "average",
  "frequency",
  "first-occurrence",
  "bounded",
])

export const linkedListTraversalInputSchema = z
  .object({
    values: z
      .array(
        z
          .number()
          .int()
          .min(LINKED_LIST_TRAVERSAL_LIMITS.minValue)
          .max(LINKED_LIST_TRAVERSAL_LIMITS.maxValue),
      )
      .min(LINKED_LIST_TRAVERSAL_LIMITS.minNodes)
      .max(LINKED_LIST_TRAVERSAL_LIMITS.maxNodes),
    kind: linkedListKindSchema.default("singly"),
    direction: traversalDirectionSchema.default("forward"),
    operation: traversalOperationSchema.optional(),
    target: z
      .number()
      .int()
      .min(LINKED_LIST_TRAVERSAL_LIMITS.minValue)
      .max(LINKED_LIST_TRAVERSAL_LIMITS.maxValue)
      .optional(),
    visitLimit: z
      .number()
      .int()
      .min(LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit)
      .max(LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit)
      .optional(),
    seed: z.number().int().optional(),
    presetId: z.custom<InputPresetId>().optional(),
    topology: z.custom<LinkedListState>().optional(),
  })
  .superRefine((val, ctx) => {
    const activeKind = val.topology?.kind ?? val.kind
    if (val.direction === "backward" && !linkedListSupportsPrev(activeKind)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["direction"],
        message: `Backward traversal requires previous references and is unsupported on "${activeKind}" lists.`,
      })
    }
  })

export type LinkedListTraversalInput = z.infer<typeof linkedListTraversalInputSchema>

export function normalizeLinkedListKind(raw?: string): LinkedListKind {
  if (
    raw === "singly" ||
    raw === "doubly" ||
    raw === "circular-singly" ||
    raw === "circular-doubly"
  ) {
    return raw
  }
  return "singly"
}

export function normalizeLinkedListDirection(
  raw?: string,
  kind: LinkedListKind = "singly",
): LinkedListTraversalDirection {
  if (raw === "backward" && linkedListSupportsPrev(kind)) {
    return "backward"
  }
  return "forward"
}

export function normalizeLinkedListOperation(
  raw?: string,
): LinkedListTraversalOperation {
  if (
    raw === "visit" ||
    raw === "sum" ||
    raw === "count" ||
    raw === "min" ||
    raw === "max" ||
    raw === "average" ||
    raw === "frequency" ||
    raw === "first-occurrence" ||
    raw === "bounded"
  ) {
    return raw
  }
  return "visit"
}
