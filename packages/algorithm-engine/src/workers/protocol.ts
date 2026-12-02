import { z } from "zod"
import type { ExecutionLimits, UniversalVisualizationState } from "../core/contracts"
import type { ExecutionTrace } from "../core/trace-builder"
import { generateExecutionTrace } from "../core/trace-builder"
import type { AlgorithmRegistry } from "../registry/algorithm-registry"

export const workerRequestSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("execute"),
    requestId: z.string().min(1),
    algorithmId: z.string().min(1),
    allowFixtures: z.boolean().optional(),
    variant: z.string().optional(),
    input: z.unknown(),
    seed: z.number().int().optional(),
    checkpointInterval: z.number().int().optional(),
    limits: z
      .object({
        maxTraceEvents: z.number().int().positive().optional(),
        maxTraceMemoryBytes: z.number().int().positive().optional(),
        generationTimeoutMs: z.number().int().positive().optional(),
      })
      .optional(),
  }),
  z.object({
    type: z.literal("cancel"),
    requestId: z.string().min(1),
  }),
])

export type WorkerRequest = z.infer<typeof workerRequestSchema>

export type WorkerResponse<
  TInput = unknown,
  TState extends UniversalVisualizationState = UniversalVisualizationState,
> =
  | { type: "progress"; requestId: string; eventCount: number }
  | { type: "completed"; requestId: string; trace: ExecutionTrace<TInput, TState> }
  | {
      type: "failure"
      requestId: string
      code:
        | "UNKNOWN_ALGORITHM"
        | "VALIDATION_ERROR"
        | "LIMIT_EXCEEDED"
        | "CANCELLED"
        | "EXECUTION_ERROR"
      message: string
    }

/**
 * Pure worker dispatcher usable both inside a real browser `Worker` global scope
 * and inside Vitest unit tests without requiring headless worker shims.
 */
export function handleWorkerRequest(
  rawMessage: unknown,
  registry: AlgorithmRegistry,
  postResponse: (response: WorkerResponse) => void,
  cancelledRequests: Set<string>,
) {
  const parsed = workerRequestSchema.safeParse(rawMessage)
  if (!parsed.success) {
    postResponse({
      type: "failure",
      requestId: "unknown",
      code: "VALIDATION_ERROR",
      message: "Malformed worker request payload.",
    })
    return
  }

  const msg = parsed.data
  if (msg.type === "cancel") {
    cancelledRequests.add(msg.requestId)
    return
  }

  const definition = registry.resolve(msg.algorithmId, {
    allowFixtures: Boolean(msg.allowFixtures),
  })
  if (!definition) {
    postResponse({
      type: "failure",
      requestId: msg.requestId,
      code: "UNKNOWN_ALGORITHM",
      message: `Algorithm "${msg.algorithmId}" is not registered.`,
    })
    return
  }

  const outcome = generateExecutionTrace(definition, msg.input, {
    seed: msg.seed,
    variant: msg.variant,
    checkpointInterval: msg.checkpointInterval,
    limits: msg.limits as Partial<ExecutionLimits> | undefined,
    isCancelled: () => cancelledRequests.has(msg.requestId),
    onProgress: (eventCount) =>
      postResponse({
        type: "progress",
        requestId: msg.requestId,
        eventCount,
      }),
  })

  cancelledRequests.delete(msg.requestId)

  if (!outcome.ok) {
    postResponse({
      type: "failure",
      requestId: msg.requestId,
      code: outcome.code,
      message: outcome.message,
    })
    return
  }

  postResponse({
    type: "completed",
    requestId: msg.requestId,
    trace: outcome.trace,
  })
}
