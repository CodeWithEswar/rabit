import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  LinkedListKind,
  LinkedListReversalMode,
} from "../../../structures/linked-list/types"

export const LINKED_LIST_REVERSAL_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultSublistStart: 1,
  defaultSublistEnd: 5,
  defaultSeed: 20260404,
} as const

export const LINKED_LIST_REVERSAL_MODES: readonly {
  id: LinkedListReversalMode
  label: string
  description: string
  requiredKind: LinkedListKind
}[] = [
  {
    id: "iterative-singly",
    label: "Iterative (Singly)",
    description: "In-place 3-pointer reversal (PREVIOUS, CURRENT, NEXT) in Θ(n) time and Θ(1) space.",
    requiredKind: "singly",
  },
  {
    id: "recursive-singly",
    label: "Recursive (Singly)",
    description: "Call-stack unwinding reversal in Θ(n) time and Θ(n) stack space.",
    requiredKind: "singly",
  },
  {
    id: "iterative-doubly",
    label: "Iterative (Doubly)",
    description: "Exchange original next/prev fields per node and swap head/tail.",
    requiredKind: "doubly",
  },
  {
    id: "circular-singly",
    label: "Circular Singly",
    description: "Reverse circular singly links starting with previous = tail, preserving tail.next = head.",
    requiredKind: "circular-singly",
  },
  {
    id: "circular-doubly",
    label: "Circular Doubly",
    description: "Exchange next/prev links around the full ring preserving both circular boundary invariants.",
    requiredKind: "circular-doubly",
  },
  {
    id: "sublist",
    label: "Sublist [start, end)",
    description: "Reverse half-open linear singly range [start, end) and reconnect boundaries.",
    requiredKind: "singly",
  },
]

const REVERSAL_MODE_SET = new Set<string>(
  LINKED_LIST_REVERSAL_MODES.map((m) => m.id),
)

export function defaultReversalModeForKind(
  kind: LinkedListKind,
): LinkedListReversalMode {
  switch (kind) {
    case "doubly":
      return "iterative-doubly"
    case "circular-singly":
      return "circular-singly"
    case "circular-doubly":
      return "circular-doubly"
    default:
      return "iterative-singly"
  }
}

export function normalizeLinkedListReversalMode(
  raw?: string | null,
  kind: LinkedListKind = "singly",
): LinkedListReversalMode {
  if (raw && REVERSAL_MODE_SET.has(raw)) {
    return raw as LinkedListReversalMode
  }
  return defaultReversalModeForKind(kind)
}

export function isReversalModeCompatibleWithKind(
  mode: LinkedListReversalMode,
  kind: LinkedListKind,
): boolean {
  const spec = LINKED_LIST_REVERSAL_MODES.find((m) => m.id === mode)
  return spec ? spec.requiredKind === kind : false
}

export const linkedListReversalInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .int()
        .min(LINKED_LIST_REVERSAL_LIMITS.minValue)
        .max(LINKED_LIST_REVERSAL_LIMITS.maxValue),
    )
    .min(LINKED_LIST_REVERSAL_LIMITS.minNodes)
    .max(LINKED_LIST_REVERSAL_LIMITS.maxNodes),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  mode: z
    .enum([
      "iterative-singly",
      "recursive-singly",
      "iterative-doubly",
      "circular-singly",
      "circular-doubly",
      "sublist",
    ])
    .optional(),
  sublistStart: z.number().int().optional(),
  sublistEnd: z.number().int().optional(),
  seed: z.number().int().optional(),
})

export type LinkedListReversalInput = z.infer<typeof linkedListReversalInputSchema>
