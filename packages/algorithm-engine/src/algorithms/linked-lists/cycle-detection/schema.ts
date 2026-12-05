import { z } from "zod"
import { LINKED_LIST_CONSTRAINTS } from "../../../structures/linked-list/invariants"
import type {
  CycleDetectionAnalysisMode,
  CycleDetectionStrategy,
  LinkedListState,
} from "../../../structures/linked-list/types"

export const CYCLE_DETECTION_LIMITS = {
  minNodes: LINKED_LIST_CONSTRAINTS.minNodes,
  maxNodes: LINKED_LIST_CONSTRAINTS.maxNodes,
  minValue: LINKED_LIST_CONSTRAINTS.minValue,
  maxValue: LINKED_LIST_CONSTRAINTS.maxValue,
  defaultCycleEntryIndex: 2,
  defaultSeed: 20260406,
} as const

export const CYCLE_DETECTION_STRATEGIES: readonly {
  id: CycleDetectionStrategy
  label: string
  description: string
}[] = [
  {
    id: "floyd",
    label: "Floyd's Tortoise & Hare",
    description:
      "Constant Θ(1) auxiliary space cycle detection, entry discovery, and length measurement.",
  },
  {
    id: "visited-map",
    label: "Visited Map (Hash Set)",
    description:
      "Tracks seen NodeId identities in an expected-O(1) lookup table using Θ(n + 1) auxiliary space.",
  },
]

export const CYCLE_DETECTION_ANALYSIS_MODES: readonly {
  id: CycleDetectionAnalysisMode
  label: string
  description: string
}[] = [
  {
    id: "complete",
    label: "Complete Cycle Analysis",
    description:
      "Execute cycle detection, entry discovery (μ), and cycle length measurement (λ).",
  },
  {
    id: "detect-and-entry",
    label: "Detect + Find Entry",
    description: "Stop cleanly after identifying the cycle entry and prefix length μ.",
  },
  {
    id: "detect-only",
    label: "Detect Cycle Only",
    description:
      "Stop immediately at the first meeting node (or null termination) without entry discovery.",
  },
]

export function normalizeCycleDetectionStrategy(
  raw?: string | null,
): CycleDetectionStrategy {
  if (raw === "visited-map") return "visited-map"
  return "floyd"
}

export function normalizeCycleDetectionAnalysisMode(
  raw?: string | null,
): CycleDetectionAnalysisMode {
  if (raw === "detect-only" || raw === "detect-and-entry") return raw
  return "complete"
}

export const cycleDetectionInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .int()
        .min(CYCLE_DETECTION_LIMITS.minValue)
        .max(CYCLE_DETECTION_LIMITS.maxValue),
    )
    .min(CYCLE_DETECTION_LIMITS.minNodes)
    .max(CYCLE_DETECTION_LIMITS.maxNodes),
  kind: z
    .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
    .default("singly"),
  strategy: z.enum(["floyd", "visited-map"]).optional(),
  analysisMode: z
    .enum(["detect-only", "detect-and-entry", "complete"])
    .default("complete"),
  cycleEnabled: z.boolean().default(true),
  cycleEntryIndex: z.number().int().nullable().optional(),
  topology: z.custom<LinkedListState>().optional(),
  seed: z.number().int().optional(),
})

export type CycleDetectionInput = z.infer<typeof cycleDetectionInputSchema>
